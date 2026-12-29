using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using Org.Brotli.Dec;

namespace VencordInstaller
{
    public class PhoenixStatus
    {
        public bool IsPhoenixInstalled { get; set; }
        public bool IsSunbirdInstalled { get; set; }
        public bool HasDesktopShortcut { get; set; }
        public bool HasStartMenuShortcut { get; set; }
        public string Version { get; set; }
        public string AppDir { get; set; }
    }

    public static class PhoenixCore
    {
        private const string SunbirdDiscordJsonUrl = "https://assets.sunbird.tools/discord.json";
        private const string SunbirdReleasesBase = "https://github.com/sunbird-tools/sunbird/releases/latest/download";
        private const string FakeNitroUrl = "https://github.com/sunbird-tools/plugins/releases/latest/download/fakenitro.wasm";
        private const string DesktopThemesUrl = "https://assets.sunbird.tools/plugins/desktop-themes.wasm";
        private const string PhoenixAumid = "com.discord.libdiscord";

        private static readonly string[] AccessGateExperiments = new string[]
        {
            "2026-11-phoenix-app-access",
            "2026-12-phoenix-app-access",
            "2026-12-phoenix-app-access-desktop",
            "2027-01-phoenix-app-access",
            "2027-01-phoenix-app-access-desktop",
            "2027-02-phoenix-app-access",
            "2027-02-phoenix-app-access-desktop",
            "2027-03-phoenix-app-access",
            "2027-03-phoenix-app-access-desktop"
        };

        private static string GetLocalAppDataRoot()
        {
            if (UpdaterCore.GetLoopbackManifestUrl() != null)
            {
                string testDir = Environment.GetEnvironmentVariable("IMCORD_TEST_DIR");
                if (!string.IsNullOrEmpty(testDir))
                    return Path.Combine(testDir, "LocalAppData");
            }
            return Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        }

        public static string PhoenixBaseDir
        {
            get { return Path.Combine(GetLocalAppDataRoot(), "DiscordPhoenix"); }
        }

        public static string PhoenixAppDir
        {
            get { return Path.Combine(PhoenixBaseDir, "app"); }
        }

        public static string PhoenixPluginsDir
        {
            get { return Path.Combine(PhoenixBaseDir, "sunbird", "plugins"); }
        }

        public static string SunbirdDir
        {
            get { return Path.Combine(GetLocalAppDataRoot(), "Sunbird"); }
        }

        public static string SunbirdExePath
        {
            get { return Path.Combine(SunbirdDir, "sunbird.exe"); }
        }

        public static string DesktopShortcutPath
        {
            get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Discord.lnk"); }
        }

        public static string StartMenuShortcutPath
        {
            get
            {
                string programs = Environment.GetFolderPath(Environment.SpecialFolder.Programs);
                return Path.Combine(programs, "Discord (Phoenix).lnk");
            }
        }

        private static string FindPhoenixExe(string appDir)
        {
            string p1 = Path.Combine(appDir, "Discord.exe");
            if (File.Exists(p1)) return p1;
            string p2 = Path.Combine(appDir, "DiscordDevelopment.exe");
            if (File.Exists(p2)) return p2;
            return null;
        }

        public static PhoenixStatus GetStatus()
        {
            string exe = FindPhoenixExe(PhoenixAppDir);
            string version = null;
            if (!string.IsNullOrEmpty(exe))
            {
                try
                {
                    FileVersionInfo fvi = FileVersionInfo.GetVersionInfo(exe);
                    version = !string.IsNullOrEmpty(fvi.ProductVersion) ? fvi.ProductVersion : fvi.FileVersion;
                }
                catch { }
            }

            return new PhoenixStatus
            {
                IsPhoenixInstalled = !string.IsNullOrEmpty(exe),
                IsSunbirdInstalled = File.Exists(SunbirdExePath),
                HasDesktopShortcut = File.Exists(DesktopShortcutPath),
                HasStartMenuShortcut = File.Exists(StartMenuShortcutPath),
                Version = version,
                AppDir = PhoenixAppDir
            };
        }

        private static bool IsArm64Os()
        {
            string arch = Environment.GetEnvironmentVariable("PROCESSOR_ARCHITECTURE") ?? "";
            string arch2 = Environment.GetEnvironmentVariable("PROCESSOR_ARCHITEW6432") ?? "";
            return arch.IndexOf("ARM64", StringComparison.OrdinalIgnoreCase) >= 0 ||
                   arch2.IndexOf("ARM64", StringComparison.OrdinalIgnoreCase) >= 0;
        }

        public static void InstallAndPatchPhoenix(Action<string> log = null, bool launchAfter = true)
        {
            if (log == null) log = delegate(string s) { };
            UpdaterCore.ConfigureNetworking();

            bool arm64 = IsArm64Os();
            if (arm64)
                throw new NotSupportedException("Windows ARM64 native PE patching is not yet supported by iMCord Phoenix installer (x64 required).");

            string platformKey = "windows-x86_64";
            log("Fetching Sunbird's pinned Discord Phoenix build info...");
            string discordJson = DownloadString(SunbirdDiscordJsonUrl);
            JavaScriptSerializer ser = new JavaScriptSerializer();
            ser.MaxJsonLength = 10 * 1024 * 1024;
            Dictionary<string, object> root = ser.Deserialize<Dictionary<string, object>>(discordJson);
            Dictionary<string, object> distros = root != null && root.ContainsKey("distros")
                ? root["distros"] as Dictionary<string, object>
                : null;
            Dictionary<string, object> distroInfo = distros != null && distros.ContainsKey(platformKey)
                ? distros[platformKey] as Dictionary<string, object>
                : null;

            if (distroInfo == null)
                throw new InvalidDataException("Could not find " + platformKey + " build in Sunbird discord.json.");

            string version = Convert.ToString(distroInfo["version"]);
            string distroUrl = Convert.ToString(distroInfo["url"]);
            string expectedSha = Convert.ToString(distroInfo["sha256"]).Trim().ToLowerInvariant();
            long expectedSize = distroInfo.ContainsKey("size") ? Convert.ToInt64(distroInfo["size"]) : 0;

            if (string.IsNullOrEmpty(distroUrl))
                throw new InvalidDataException("Missing download URL in Sunbird discord.json.");

            Directory.CreateDirectory(PhoenixBaseDir);
            string tempDir = Path.Combine(PhoenixBaseDir, ".imcord-phoenix-" + Guid.NewGuid().ToString("N").Substring(0, 8));
            Directory.CreateDirectory(tempDir);

            string distroPath = Path.Combine(tempDir, "full.distro");
            string stagingApp = Path.Combine(tempDir, "app");
            string backupApp = Path.Combine(tempDir, "previous");

            try
            {
                log("Downloading Discord Phoenix " + version + "...");
                string actualSha = DownloadFileWithSha256(distroUrl, distroPath, expectedSize, delegate(int pct)
                {
                    log(string.Format("Downloading Discord Phoenix {0} ({1}%)...", version, pct));
                });

                if (!string.IsNullOrEmpty(expectedSha) &&
                    !string.Equals(actualSha, expectedSha, StringComparison.OrdinalIgnoreCase))
                {
                    throw new InvalidDataException("Downloaded Discord Phoenix archive failed SHA-256 verification.");
                }

                log("Decompressing and patching Discord Phoenix " + version + "...");
                ExtractAndPatchDistro(distroPath, stagingApp, log);

                log("Closing running Discord Phoenix processes (original Discord untouched)...");
                KillPhoenixOnly();

                log("Installing patched Discord Phoenix to " + PhoenixAppDir + "...");
                SwapDirectoryAtomic(stagingApp, PhoenixAppDir, backupApp);

                log("Installing Sunbird launcher & loader...");
                InstallSunbird(platformKey, log);

                log("Installing default plugins (FakeNitro, Desktop Themes, Quest Completer)...");
                InstallDefaultPlugins(log);

                log("Creating unified Discord shortcuts (Desktop & Start Menu)...");
                CreatePhoenixShortcuts(log);

                if (launchAfter && UpdaterCore.GetLoopbackManifestUrl() == null)
                {
                    log("Launching Discord Phoenix with Sunbird...");
                    LaunchPhoenix();
                }

                log("Discord Phoenix " + version + " + Sunbird installed cleanly!");
            }
            finally
            {
                try
                {
                    if (Directory.Exists(tempDir))
                        Directory.Delete(tempDir, true);
                }
                catch { }
            }
        }

        public static void ExtractAndPatchDistro(string distroPath, string outputDir, Action<string> log = null)
        {
            if (log == null) log = delegate(string s) { };
            Directory.CreateDirectory(outputDir);

            bool patchedExe = false;
            HashSet<string> seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            using (FileStream fs = new FileStream(distroPath, FileMode.Open, FileAccess.Read, FileShare.Read, 131072))
            using (BrotliInputStream brotli = new BrotliInputStream(fs, 65536))
            {
                byte[] header = new byte[512];
                string longName = null;

                while (true)
                {
                    ReadExact(brotli, header, 0, 512);
                    if (IsAllZero(header))
                        break;

                    long expectedChecksum = ParseOctal(header, 148, 8);
                    long actualChecksum = 0;
                    for (int i = 0; i < 512; i++)
                    {
                        actualChecksum += (i >= 148 && i < 156) ? 32 : header[i];
                    }
                    if (actualChecksum != expectedChecksum)
                        throw new InvalidDataException("Invalid tar header checksum in Phoenix distro.");

                    long size = ParseOctal(header, 124, 12);
                    long padding = (512 - (size % 512)) % 512;
                    byte typeFlag = header[156];

                    if (typeFlag == 0x4C)
                    {
                        byte[] nameBytes = new byte[size];
                        ReadExact(brotli, nameBytes, 0, (int)size);
                        longName = ReadNullTerminatedUtf8(nameBytes, 0, nameBytes.Length);
                        SkipExact(brotli, padding);
                        continue;
                    }

                    string rawPath = longName ?? ReadNullTerminatedUtf8(header, 0, 100);
                    longName = null;

                    if (rawPath == "delta_manifest.json")
                    {
                        SkipExact(brotli, size + padding);
                        continue;
                    }

                    if ((typeFlag != 0 && typeFlag != 0x30) || !rawPath.StartsWith("files/", StringComparison.Ordinal))
                    {
                        SkipExact(brotli, size + padding);
                        continue;
                    }

                    string relName = rawPath.Substring("files/".Length);
                    string[] parts = relName.Split('/');
                    foreach (string part in parts)
                    {
                        if (string.IsNullOrEmpty(part) || part == "." || part == ".." ||
                            part.EndsWith(" ") || part.EndsWith(".") ||
                            part.IndexOf('\\') >= 0 || part.IndexOf(':') >= 0)
                        {
                            throw new InvalidDataException("Unsafe tar path in Phoenix distro: " + relName);
                        }
                    }
                    if (!seen.Add(relName))
                        throw new InvalidDataException("Duplicate tar entry: " + relName);

                    string destPath = Path.Combine(outputDir, relName.Replace('/', Path.DirectorySeparatorChar));
                    string destParent = Path.GetDirectoryName(destPath);
                    if (!string.IsNullOrEmpty(destParent) && !Directory.Exists(destParent))
                        Directory.CreateDirectory(destParent);

                    if (string.Equals(relName, "Discord.exe", StringComparison.OrdinalIgnoreCase) ||
                        string.Equals(relName, "DiscordDevelopment.exe", StringComparison.OrdinalIgnoreCase))
                    {
                        log("Reading " + relName + " for binary patching...");
                        if (size > int.MaxValue)
                            throw new InvalidDataException("Executable exceeds supported buffer size.");
                        byte[] exeBytes = new byte[(int)size];
                        ReadExact(brotli, exeBytes, 0, (int)size);

                        PatchPhoenixPeX64(exeBytes, relName, log);
                        patchedExe = true;

                        log("Writing patched " + relName + "...");
                        File.WriteAllBytes(destPath, exeBytes);
                    }
                    else
                    {
                        CopyExactToFile(brotli, destPath, size);
                    }

                    SkipExact(brotli, padding);
                }
            }

            if (!patchedExe)
                throw new InvalidDataException("Phoenix archive did not contain Discord.exe or DiscordDevelopment.exe.");
        }

        public static void PatchPhoenixPeX64(byte[] exeBytes, string exeName, Action<string> log)
        {
            PeImage pe = PeImage.Parse(exeBytes);
            if (pe.Machine != 0x8664)
                throw new InvalidDataException("Expected x64 PE executable for " + exeName + ".");

            log("Patching Phoenix access gate in " + exeName + "...");
            int gateCount = PatchAccessGate(pe, exeBytes);
            log("Access gate patched (" + gateCount + " evaluator(s)).");

            try
            {
                PatchBuildExpiry(pe, exeBytes);
                log("Build expiry timer disabled.");
            }
            catch (Exception ex)
            {
                log("Warning: Could not disable build expiry: " + ex.Message);
            }

            try
            {
                PatchExperimentSettings(pe, exeBytes);
                log("Discord Experiments tab unlocked.");
            }
            catch (Exception ex)
            {
                log("Warning: Could not unlock Experiments tab: " + ex.Message);
            }
        }

        private static void KillPhoenixOnly()
        {
            string phoenixPrefix = PhoenixBaseDir.TrimEnd('\\') + "\\";
            string sunbirdPrefix = SunbirdDir.TrimEnd('\\') + "\\";

            foreach (Process p in Process.GetProcesses())
            {
                try
                {
                    string procPath = null;
                    try { procPath = p.MainModule != null ? p.MainModule.FileName : null; }
                    catch { continue; }

                    if (string.IsNullOrEmpty(procPath)) continue;
                    if (procPath.StartsWith(phoenixPrefix, StringComparison.OrdinalIgnoreCase) ||
                        procPath.StartsWith(sunbirdPrefix, StringComparison.OrdinalIgnoreCase))
                    {
                        p.Kill();
                        p.WaitForExit(3000);
                    }
                }
                catch { }
            }
            Thread.Sleep(500);
        }

        private static void SwapDirectoryAtomic(string staging, string destination, string backup)
        {
            bool replacing = Directory.Exists(destination);
            if (replacing)
            {
                Directory.Move(destination, backup);
            }
            try
            {
                Directory.Move(staging, destination);
            }
            catch
            {
                if (replacing && !Directory.Exists(destination) && Directory.Exists(backup))
                {
                    try { Directory.Move(backup, destination); } catch { }
                }
                throw;
            }
        }

        private static void InstallSunbird(string platformKey, Action<string> log)
        {
            Directory.CreateDirectory(SunbirdDir);

            string launcherName = "sunbird-" + platformKey + ".exe";
            string loaderName = "phoenix-" + platformKey + ".dll";

            string launcherTmp = SunbirdExePath + ".tmp";
            DownloadFileWithSha256(SunbirdReleasesBase + "/" + launcherName, launcherTmp, 0, null);
            UpdaterCore.MoveOverwrite(launcherTmp, SunbirdExePath);

            string dllPath = Path.Combine(SunbirdDir, "phoenix.dll");
            string dllTmp = dllPath + ".tmp";
            DownloadFileWithSha256(SunbirdReleasesBase + "/" + loaderName, dllTmp, 0, null);
            UpdaterCore.MoveOverwrite(dllTmp, dllPath);

            try
            {
                string verJson = DownloadString(SunbirdReleasesBase + "/version.json");
                JavaScriptSerializer ser = new JavaScriptSerializer();
                Dictionary<string, object> vObj = ser.Deserialize<Dictionary<string, object>>(verJson);
                if (vObj != null && vObj.ContainsKey("loader") && vObj["loader"] != null)
                {
                    string loaderVer = Convert.ToString(vObj["loader"]).Trim();
                    if (!string.IsNullOrEmpty(loaderVer))
                        File.WriteAllText(Path.Combine(SunbirdDir, "version.txt"), loaderVer, new UTF8Encoding(false));
                }
            }
            catch (Exception ex)
            {
                log("Notice: Could not write Sunbird version.txt: " + ex.Message);
            }

            File.WriteAllText(Path.Combine(SunbirdDir, "discord.txt"), PhoenixAppDir, new UTF8Encoding(false));
        }

        private static void InstallDefaultPlugins(Action<string> log)
        {
            Directory.CreateDirectory(PhoenixPluginsDir);

            string fakeNitroPath = Path.Combine(PhoenixPluginsDir, "fakenitro.wasm");
            string fakeNitroTmp = fakeNitroPath + ".tmp";
            DownloadFileWithSha256(FakeNitroUrl, fakeNitroTmp, 0, null);
            UpdaterCore.MoveOverwrite(fakeNitroTmp, fakeNitroPath);
            log("Installed FakeNitro plugin (enabled by default).");

            string themesPath = Path.Combine(PhoenixPluginsDir, "desktop-themes.wasm");
            string themesTmp = themesPath + ".tmp";
            DownloadFileWithSha256(DesktopThemesUrl, themesTmp, 0, null);
            UpdaterCore.MoveOverwrite(themesTmp, themesPath);
            log("Installed Desktop Themes plugin (enabled by default).");

            string questPath = Path.Combine(PhoenixPluginsDir, "quest-completer.js");
            File.WriteAllText(questPath, QuestCompleterPluginSource, new UTF8Encoding(false));
            log("Installed Quest Completer plugin (enabled by default).");

            EnsurePluginsEnabledInConfig(new string[] { "fakenitro", "desktop-themes", "quest-completer" });
        }

        private static void EnsurePluginsEnabledInConfig(string[] pluginNames)
        {
            try
            {
                string cfgPath = Path.Combine(PhoenixBaseDir, "sunbird", "plugins.json");
                if (!File.Exists(cfgPath)) return;

                JavaScriptSerializer ser = new JavaScriptSerializer();
                Dictionary<string, object> cfg = ser.Deserialize<Dictionary<string, object>>(File.ReadAllText(cfgPath, Encoding.UTF8));
                if (cfg == null || !cfg.ContainsKey("disabled")) return;

                System.Collections.ArrayList disabled = cfg["disabled"] as System.Collections.ArrayList;
                if (disabled == null) return;

                HashSet<string> ensure = new HashSet<string>(pluginNames, StringComparer.OrdinalIgnoreCase);
                List<object> kept = new List<object>();
                bool changed = false;
                foreach (object item in disabled)
                {
                    string s = Convert.ToString(item);
                    if (ensure.Contains(s))
                    {
                        changed = true;
                        continue;
                    }
                    kept.Add(item);
                }

                if (changed)
                {
                    cfg["disabled"] = kept;
                    File.WriteAllText(cfgPath, ser.Serialize(cfg), new UTF8Encoding(false));
                }
            }
            catch { }
        }

        public static void CreatePhoenixShortcuts(Action<string> log = null)
        {
            if (log == null) log = delegate(string s) { };

            if (!File.Exists(SunbirdExePath))
                throw new FileNotFoundException("Sunbird launcher not found. Please install Discord Phoenix first.");

            string exe = FindPhoenixExe(PhoenixAppDir);
            if (string.IsNullOrEmpty(exe))
                throw new FileNotFoundException("Discord Phoenix is not installed yet. Please run Install & patch Phoenix first.");

            string appIco = Path.Combine(PhoenixAppDir, "app.ico");
            string iconPath = File.Exists(appIco) ? appIco : exe;

            string desktopLnk = DesktopShortcutPath;
            string startMenuLnk = StartMenuShortcutPath;

            string startMenuDir = Path.GetDirectoryName(startMenuLnk);
            if (!string.IsNullOrEmpty(startMenuDir) && !Directory.Exists(startMenuDir))
                Directory.CreateDirectory(startMenuDir);

            CreateAumidShortcut(desktopLnk, SunbirdExePath, SunbirdDir, iconPath, "Discord (Phoenix + Sunbird)", PhoenixAumid);
            CreateAumidShortcut(startMenuLnk, SunbirdExePath, SunbirdDir, iconPath, "Discord (Phoenix + Sunbird)", PhoenixAumid);

            log("Shortcuts ready: Desktop (Discord) & Start Menu (Discord (Phoenix)).");
        }

        public static void LaunchPhoenix()
        {
            if (!File.Exists(SunbirdExePath)) return;
            Process.Start(new ProcessStartInfo(SunbirdExePath)
            {
                UseShellExecute = true,
                WorkingDirectory = SunbirdDir
            });
        }

        // ==================== HTTP HELPERS ====================

        private static string DownloadString(string url)
        {
            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(url);
            req.Method = "GET";
            req.UserAgent = "iMCord-Installer/" + BuildInfo.Version;
            req.Timeout = 15000;
            req.ReadWriteTimeout = 20000;
            req.AllowAutoRedirect = true;

            using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
            using (Stream s = resp.GetResponseStream())
            using (StreamReader sr = new StreamReader(s, Encoding.UTF8))
            {
                return sr.ReadToEnd();
            }
        }

        private static string DownloadFileWithSha256(string url, string destPath, long expectedSize, Action<int> onPercent)
        {
            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(url);
            req.Method = "GET";
            req.UserAgent = "iMCord-Installer/" + BuildInfo.Version;
            req.Timeout = 30000;
            req.ReadWriteTimeout = 60000;
            req.AllowAutoRedirect = true;

            using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
            using (Stream net = resp.GetResponseStream())
            using (SHA256 sha = SHA256.Create())
            using (FileStream fs = new FileStream(destPath, FileMode.Create, FileAccess.Write, FileShare.None, 131072))
            {
                long total = resp.ContentLength > 0 ? resp.ContentLength : expectedSize;
                long done = 0;
                int lastPct = -1;
                byte[] buf = new byte[81920];
                int read;
                while ((read = net.Read(buf, 0, buf.Length)) > 0)
                {
                    sha.TransformBlock(buf, 0, read, null, 0);
                    fs.Write(buf, 0, read);
                    done += read;
                    if (onPercent != null && total > 0)
                    {
                        int pct = (int)Math.Min(100, (done * 100L) / total);
                        if (pct >= lastPct + 2 || pct == 100)
                        {
                            lastPct = pct;
                            onPercent(pct);
                        }
                    }
                }
                sha.TransformFinalBlock(new byte[0], 0, 0);
                StringBuilder sb = new StringBuilder(sha.Hash.Length * 2);
                for (int i = 0; i < sha.Hash.Length; i++)
                    sb.Append(sha.Hash[i].ToString("x2"));
                return sb.ToString();
            }
        }

        // ==================== TAR STREAM HELPERS ====================

        private static void ReadExact(Stream s, byte[] buf, int offset, int count)
        {
            int pos = 0;
            while (pos < count)
            {
                int n = s.Read(buf, offset + pos, count - pos);
                if (n <= 0)
                    throw new EndOfStreamException("Unexpected end of Phoenix tar archive.");
                pos += n;
            }
        }

        private static void SkipExact(Stream s, long count)
        {
            byte[] discard = new byte[8192];
            long rem = count;
            while (rem > 0)
            {
                int take = (int)Math.Min(discard.Length, rem);
                int n = s.Read(discard, 0, take);
                if (n <= 0)
                    throw new EndOfStreamException("Unexpected end of Phoenix tar archive while skipping.");
                rem -= n;
            }
        }

        private static void CopyExactToFile(Stream s, string destPath, long count)
        {
            byte[] buf = new byte[65536];
            long rem = count;
            using (FileStream fs = new FileStream(destPath, FileMode.Create, FileAccess.Write, FileShare.None, 65536))
            {
                while (rem > 0)
                {
                    int take = (int)Math.Min(buf.Length, rem);
                    int n = s.Read(buf, 0, take);
                    if (n <= 0)
                        throw new EndOfStreamException("Unexpected end of Phoenix tar entry: " + destPath);
                    fs.Write(buf, 0, n);
                    rem -= n;
                }
            }
        }

        private static bool IsAllZero(byte[] buf)
        {
            for (int i = 0; i < buf.Length; i++)
                if (buf[i] != 0) return false;
            return true;
        }

        private static string ReadNullTerminatedUtf8(byte[] buf, int offset, int maxLen)
        {
            int end = offset;
            int limit = offset + maxLen;
            while (end < limit && buf[end] != 0) end++;
            return Encoding.UTF8.GetString(buf, offset, end - offset);
        }

        private static long ParseOctal(byte[] buf, int offset, int maxLen)
        {
            string s = ReadNullTerminatedUtf8(buf, offset, maxLen).Trim();
            if (string.IsNullOrEmpty(s)) return 0;
            long val = 0;
            for (int i = 0; i < s.Length; i++)
            {
                char c = s[i];
                if (c < '0' || c > '7')
                    throw new InvalidDataException("Invalid octal field in tar header: " + s);
                val = (val << 3) | (long)(uint)(c - '0');
            }
            return val;
        }

        // ==================== PE64 PARSER & NATIVE PATCHERS ====================

        private class PeSection
        {
            public string Name;
            public uint Rva;
            public ulong Address;
            public int FileOffset;
            public int Size;
            public bool Executable;
        }

        private struct CodeRef
        {
            public ulong Start;
            public ulong End;
            public ulong Target;
        }

        private struct FuncRange
        {
            public ulong Start;
            public ulong End;
        }

        private class PeImage
        {
            public byte[] Data;
            public ushort Machine;
            public ulong ImageBase;
            public uint ExceptionRva;
            public uint ExceptionSize;
            public List<PeSection> Sections = new List<PeSection>();

            public static PeImage Parse(byte[] bytes)
            {
                if (bytes.Length < 64 || ReadUInt16(bytes, 0) != 0x5A4D)
                    throw new InvalidDataException("Expected a PE image.");

                uint header = ReadUInt32(bytes, 0x3C);
                uint optional = header + 24;
                if (optional + 112 + 16 * 8 > (uint)bytes.Length ||
                    ReadUInt32(bytes, (int)header) != 0x4550 ||
                    ReadUInt16(bytes, (int)optional) != 0x020B)
                {
                    throw new InvalidDataException("Expected a 64-bit PE image.");
                }

                PeImage pe = new PeImage();
                pe.Data = bytes;
                pe.Machine = ReadUInt16(bytes, (int)header + 4);
                pe.ImageBase = ReadUInt64(bytes, (int)optional + 24);
                pe.ExceptionRva = ReadUInt32(bytes, (int)optional + 112 + 3 * 8);
                pe.ExceptionSize = ReadUInt32(bytes, (int)optional + 112 + 3 * 8 + 4);

                ushort sectionCount = ReadUInt16(bytes, (int)header + 6);
                int sectionTable = (int)optional + ReadUInt16(bytes, (int)header + 20);
                if (sectionTable + sectionCount * 40 > bytes.Length)
                    throw new InvalidDataException("Invalid PE section table.");

                for (int i = 0; i < sectionCount; i++)
                {
                    int entry = sectionTable + i * 40;
                    string name = ReadNullTerminatedUtf8(bytes, entry, 8);
                    uint virtualSize = ReadUInt32(bytes, entry + 8);
                    uint rva = ReadUInt32(bytes, entry + 12);
                    uint rawSize = ReadUInt32(bytes, entry + 16);
                    uint rawOffset = ReadUInt32(bytes, entry + 20);
                    uint chars = ReadUInt32(bytes, entry + 36);
                    int size = (int)Math.Min(virtualSize, rawSize);
                    if ((long)rawOffset + size > bytes.Length)
                        throw new InvalidDataException("PE section extends past end of file.");

                    pe.Sections.Add(new PeSection
                    {
                        Name = name,
                        Rva = rva,
                        Address = pe.ImageBase + rva,
                        FileOffset = (int)rawOffset,
                        Size = size,
                        Executable = (chars & 0x20000000U) != 0
                    });
                }

                return pe;
            }

            public PeSection GetSection(string name, bool requireExecutable)
            {
                for (int i = 0; i < Sections.Count; i++)
                {
                    PeSection s = Sections[i];
                    if (s.Name == name && s.Size > 0 && (!requireExecutable || s.Executable))
                        return s;
                }
                throw new InvalidDataException("Missing PE section: " + name);
            }

            public int RvaToFileOffset(uint rva, int size)
            {
                for (int i = 0; i < Sections.Count; i++)
                {
                    PeSection s = Sections[i];
                    if (rva >= s.Rva && (long)(rva - s.Rva) + size <= s.Size)
                        return s.FileOffset + (int)(rva - s.Rva);
                }
                throw new InvalidDataException("PE RVA is outside mapped sections.");
            }

            public bool TryLookupFunction(PeSection code, ulong refStart, ulong refEnd, int patchSize, out FuncRange range)
            {
                range = new FuncRange();
                int entrySize = 12;
                int tableOff = RvaToFileOffset(ExceptionRva, (int)ExceptionSize);
                int count = (int)(ExceptionSize / (uint)entrySize);
                uint rva = (uint)(refStart - ImageBase);

                int low = 0;
                int high = count;
                while (low < high)
                {
                    int mid = (low + high) >> 1;
                    uint midBegin = ReadUInt32(Data, tableOff + mid * entrySize);
                    if (midBegin <= rva) low = mid + 1;
                    else high = mid;
                }

                int idx = low - 1;
                if (idx < 0) return false;

                uint begin = ReadUInt32(Data, tableOff + idx * entrySize);
                uint end = ReadUInt32(Data, tableOff + idx * entrySize + 4);
                uint unwind = ReadUInt32(Data, tableOff + idx * entrySize + 8);
                if (refEnd - ImageBase > end) return false;

                // Follow chained unwind info back to primary function entry
                HashSet<uint> visited = new HashSet<uint>();
                while (visited.Add(unwind))
                {
                    int infoOff = RvaToFileOffset(unwind, 4);
                    if ((Data[infoOff] >> 3) != 4)
                        break;
                    int codes = Data[infoOff + 2];
                    uint chainedRva = unwind + 4U + (uint)(((codes + 1) & ~1) * 2);
                    int chainedOff = RvaToFileOffset(chainedRva, 12);
                    begin = ReadUInt32(Data, chainedOff);
                    end = ReadUInt32(Data, chainedOff + 4);
                    unwind = ReadUInt32(Data, chainedOff + 8);
                }

                ulong startVa = ImageBase + begin;
                ulong endVa = ImageBase + end;
                ulong codeEnd = code.Address + (ulong)code.Size;
                if (startVa < code.Address || endVa > codeEnd || begin + (uint)patchSize > end)
                    return false;

                range.Start = startVa;
                range.End = endVa;
                return true;
            }
        }

        private static ushort ReadUInt16(byte[] b, int off)
        {
            return (ushort)(b[off] | (b[off + 1] << 8));
        }

        private static uint ReadUInt32(byte[] b, int off)
        {
            return (uint)(b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24));
        }

        private static int ReadInt32(byte[] b, int off)
        {
            return (int)ReadUInt32(b, off);
        }

        private static ulong ReadUInt64(byte[] b, int off)
        {
            return (ulong)ReadUInt32(b, off) | ((ulong)ReadUInt32(b, off + 4) << 32);
        }

        private static List<int> FindBytePattern(byte[] haystack, int start, int length, byte[] needle)
        {
            List<int> results = new List<int>();
            if (needle.Length == 0 || length < needle.Length) return results;
            int end = start + length - needle.Length;
            byte first = needle[0];
            for (int i = start; i <= end; i++)
            {
                if (haystack[i] != first) continue;
                bool match = true;
                for (int j = 1; j < needle.Length; j++)
                {
                    if (haystack[i + j] != needle[j]) { match = false; break; }
                }
                if (match) results.Add(i - start);
            }
            return results;
        }

        private static List<CodeRef> FindX64References(PeImage pe, PeSection code, HashSet<ulong> targets)
        {
            List<CodeRef> refs = new List<CodeRef>();
            byte[] data = pe.Data;
            int baseOff = code.FileOffset;
            int limit = baseOff + code.Size - 6;

            for (int i = baseOff + 1; i <= limit; i++)
            {
                byte op = data[i];
                if (op != 0x8B && op != 0x8D) continue;
                byte prefix = data[i - 1];
                if (prefix != 0x48 && prefix != 0x4C) continue;
                if ((data[i + 1] & 0xC7) != 5) continue;

                ulong pc = code.Address + (ulong)(i - 1 - baseOff);
                int disp = ReadInt32(data, i + 2);
                ulong target = (ulong)((long)pc + 7L + (long)disp);
                if (targets.Contains(target))
                {
                    refs.Add(new CodeRef { Start = pc, End = pc + 7, Target = target });
                }
            }
            return refs;
        }

        private static int PatchAccessGate(PeImage pe, byte[] bytes)
        {
            PeSection code = pe.GetSection(".text", true);
            PeSection rodata = pe.GetSection(".rdata", false);

            List<PeSection> dataSegments = new List<PeSection>();
            ulong imageEnd = rodata.Address + (ulong)rodata.Size;
            for (int i = 0; i < pe.Sections.Count; i++)
            {
                PeSection s = pe.Sections[i];
                if (!s.Executable && s.Size > 0)
                {
                    dataSegments.Add(s);
                    ulong end = s.Address + (ulong)s.Size;
                    if (end > imageEnd) imageEnd = end;
                }
            }

            HashSet<int> evaluatorCodeOffsets = new HashSet<int>();
            bool foundAnyExperiment = false;

            foreach (string experiment in AccessGateExperiments)
            {
                byte[] needle = Encoding.UTF8.GetBytes(experiment);
                List<int> strHits = FindBytePattern(bytes, rodata.FileOffset, rodata.Size, needle);
                if (strHits.Count == 0) continue;

                HashSet<ulong> strVas = new HashSet<ulong>();
                foreach (int h in strHits) strVas.Add(rodata.Address + (ulong)h);

                HashSet<ulong> slots = new HashSet<ulong>();
                foreach (PeSection seg in dataSegments)
                {
                    int align = (int)((8UL - (seg.Address % 8UL)) % 8UL);
                    for (int off = align; off <= seg.Size - 16; off += 8)
                    {
                        int fOff = seg.FileOffset + off;
                        if (ReadUInt32(bytes, fOff + 8) == (uint)needle.Length &&
                            ReadUInt32(bytes, fOff + 12) == 0U &&
                            strVas.Contains(ReadUInt64(bytes, fOff)))
                        {
                            slots.Add(seg.Address + (ulong)off);
                        }
                    }
                }

                if (slots.Count == 0) continue;
                foundAnyExperiment = true;

                // Include up to 2 preceding Rust slices (e.g., treatment values before name slice)
                List<ulong> baseSlots = new List<ulong>(slots);
                foreach (ulong slot in baseSlots)
                {
                    PeSection seg = null;
                    for (int i = 0; i < dataSegments.Count; i++)
                    {
                        PeSection candidate = dataSegments[i];
                        if (slot >= candidate.Address && slot < candidate.Address + (ulong)candidate.Size)
                        {
                            seg = candidate;
                            break;
                        }
                    }
                    if (seg == null) continue;
                    int off = (int)(slot - seg.Address);
                    for (int step = 1; step <= 2; step++)
                    {
                        int prev = off - step * 16;
                        if (prev < 0) break;
                        int pfOff = seg.FileOffset + prev;
                        uint len = ReadUInt32(bytes, pfOff + 8);
                        if (len == 0 || len > 256 || ReadUInt32(bytes, pfOff + 12) != 0U) break;
                        ulong ptr = ReadUInt64(bytes, pfOff);
                        if (ptr < rodata.Address || ptr >= imageEnd) break;
                        slots.Add(seg.Address + (ulong)prev);
                    }
                }

                // Follow one level of pointer indirection
                HashSet<ulong> defs = new HashSet<ulong>(slots);
                foreach (PeSection seg in dataSegments)
                {
                    int align = (int)((8UL - (seg.Address % 8UL)) % 8UL);
                    for (int off = align; off <= seg.Size - 8; off += 8)
                    {
                        ulong ptr = ReadUInt64(bytes, seg.FileOffset + off);
                        if (defs.Contains(ptr))
                            slots.Add(seg.Address + (ulong)off);
                    }
                }

                List<CodeRef> refs = FindX64References(pe, code, slots);
                foreach (CodeRef r in refs)
                {
                    FuncRange fn;
                    int funcOff;
                    if (pe.TryLookupFunction(code, r.Start, r.End, 3, out fn))
                    {
                        funcOff = (int)(fn.Start - code.Address);
                    }
                    else
                    {
                        // Tiny PE leaf stub fallback bounded by int3 (0xCC)
                        int refOff = (int)(r.Start - code.Address);
                        int refEndOff = (int)(r.End - code.Address);
                        int begin = refOff;
                        while (begin > 0 && refOff - begin < 64 && bytes[code.FileOffset + begin - 1] != 0xCC)
                            begin--;
                        int end = refEndOff;
                        while (end < code.Size && end - refEndOff < 64 && bytes[code.FileOffset + end] != 0xCC)
                            end++;
                        if ((begin > 0 && bytes[code.FileOffset + begin - 1] != 0xCC) ||
                            bytes[code.FileOffset + end] != 0xCC ||
                            end - begin < 3)
                        {
                            throw new InvalidDataException("Phoenix host experiment reference has no function boundary.");
                        }
                        funcOff = begin;
                    }
                    evaluatorCodeOffsets.Add(funcOff);
                }
            }

            if (!foundAnyExperiment)
                throw new InvalidDataException("Missing Phoenix host access gate experiment strings.");
            if (evaluatorCodeOffsets.Count == 0)
                throw new InvalidDataException("No Phoenix host function referenced the access gate experiment.");

            // mov al, 1; ret
            foreach (int off in evaluatorCodeOffsets)
            {
                int fOff = code.FileOffset + off;
                bytes[fOff] = 0xB0;
                bytes[fOff + 1] = 0x01;
                bytes[fOff + 2] = 0xC3;
            }
            return evaluatorCodeOffsets.Count;
        }

        private static void PatchBuildExpiry(PeImage pe, byte[] bytes)
        {
            PeSection code = pe.GetSection(".text", true);
            byte[][] guards = new byte[][]
            {
                new byte[] { 0x80, 0x79, 0x11, 0x00, 0x74, 0x06, 0x31, 0xC0, 0x4C, 0x89, 0xC2, 0xC3 },
                new byte[] { 0x31, 0xC0, 0x80, 0x7A, 0x11, 0x00, 0x74, 0x06, 0x89, 0x01, 0x48, 0x89, 0xC8, 0xC3 }
            };
            int[] branchOffsets = new int[] { 4, 6 };

            const uint weekMs = 7U * 24U * 60U * 60U * 1000U;
            byte[] warnBytes = BitConverter.GetBytes(weekMs);
            byte[] expiryBytes = BitConverter.GetBytes(2U * weekMs);

            int[] patchTargets = new int[2];
            for (int g = 0; g < 2; g++)
            {
                List<int> hits = FindBytePattern(bytes, code.FileOffset, code.Size, guards[g]);
                List<int> valid = new List<int>();
                foreach (int off in hits)
                {
                    int winLen = Math.Min(256, code.Size - off);
                    List<int> dHits = FindBytePattern(bytes, code.FileOffset + off, winLen, expiryBytes);
                    List<int> wHits = FindBytePattern(bytes, code.FileOffset + off, winLen, warnBytes);
                    if (dHits.Count > 0 && wHits.Count > 0 && dHits[0] < wHits[0])
                    {
                        valid.Add(off + branchOffsets[g]);
                    }
                }
                if (valid.Count != 1)
                    throw new InvalidDataException("Could not uniquely identify Phoenix build expiry check #" + (g + 1) + ".");
                patchTargets[g] = valid[0];
            }

            foreach (int branch in patchTargets)
            {
                int fOff = code.FileOffset + branch;
                bytes[fOff] = 0x90;
                bytes[fOff + 1] = 0x90;
            }
        }

        private class JumpTableInfo
        {
            public ulong Address;
            public ulong BranchBase;
            public int EntrySize;
            public int EndCodeOffset;
            public int IndexReg;
            public int TableReg;
            public int TargetReg;
        }

        private class VisibilityDispatchInfo : JumpTableInfo
        {
            public int StartCodeOffset;
            public int FirstPanel;
            public int Count;
            public bool SplitMode;
        }

        private static bool BytesMatch(byte[] data, int off, params byte[] expected)
        {
            if (off < 0 || off + expected.Length > data.Length) return false;
            for (int i = 0; i < expected.Length; i++)
                if (data[off + i] != expected[i]) return false;
            return true;
        }

        private static JumpTableInfo ReadX64JumpTable(PeImage pe, PeSection code, int offset)
        {
            byte[] b = pe.Data;
            int f = code.FileOffset + offset;
            if (offset < 0 || offset > code.Size - 16) return null;
            if ((b[f] & 0xFB) != 0x48 || b[f + 1] != 0x8D) return null;

            byte lea = b[f + 2];
            int table = ((b[f] & 4) << 1) | ((lea >> 3) & 7);
            byte rex = b[f + 7];
            byte operand = b[f + 9];
            byte sib = b[f + 10];
            int target = ((rex & 4) << 1) | ((operand >> 3) & 7);
            int index = ((rex & 2) << 2) | ((sib >> 3) & 7);

            byte moveRex = (byte)(0x48 | ((target >> 3) << 2) | ((index >> 3) << 1) | (table >> 3));
            byte moveOp = (byte)(4 | ((target & 7) << 3));
            byte moveSib = (byte)(0x80 | ((index & 7) << 3) | (table & 7));

            if ((lea & 0xC7) != 5 ||
                !BytesMatch(b, f + 7, moveRex, 0x63, moveOp, moveSib) ||
                (table & 7) == 5 || table == 4 || index == 4 || target == 4 ||
                table == index || target == table)
            {
                return null;
            }

            int add = f + 11;
            byte opcode = b[add + 1];
            if (opcode != 0x01 && opcode != 0x03) return null;
            int reg = opcode == 0x01 ? table : target;
            int rm = opcode == 0x01 ? target : table;
            byte addRex = (byte)(0x48 | ((reg >> 3) << 2) | (rm >> 3));
            byte addOp = (byte)(0xC0 | ((reg & 7) << 3) | (rm & 7));

            byte[] jump = target < 8
                ? new byte[] { 0xFF, (byte)(0xE0 | target) }
                : new byte[] { 0x41, 0xFF, (byte)(0xE0 | (target & 7)) };

            if (!BytesMatch(b, add, addRex, opcode, addOp) || !BytesMatch(b, add + 3, jump))
                return null;

            ulong tableAddr = (ulong)((long)code.Address + offset + 7L + ReadInt32(b, f + 3));
            return new JumpTableInfo
            {
                Address = tableAddr,
                BranchBase = tableAddr,
                EntrySize = 4,
                EndCodeOffset = offset + 11 + 3 + jump.Length,
                IndexReg = index,
                TableReg = table,
                TargetReg = target
            };
        }

        private static VisibilityDispatchInfo ReadX64VisibilityDispatch(PeImage pe, PeSection code, int offset)
        {
            JumpTableInfo table = ReadX64JumpTable(pe, code, offset);
            if (table == null || table.IndexReg == 0 || table.TableReg == 0 || table.TargetReg == 0)
                return null;

            byte[] b = pe.Data;
            int baseOff = code.FileOffset;
            int compare = offset - 5;
            int idx = table.IndexReg & 7;
            int extIdx = table.IndexReg >= 8 ? 1 : 0;
            int lea = compare - 3 - extIdx * 2;
            int start = lea - 2;

            bool ok = start >= 0 && lea + extIdx + 2 < code.Size && compare + 3 < code.Size;
            if (ok)
            {
                byte operand = b[baseOff + lea + extIdx + 1];
                sbyte disp = (sbyte)b[baseOff + lea + extIdx + 2];
                int firstPanel = -disp;
                int limit = b[baseOff + compare + 2];
                bool knownOne = BytesMatch(b, baseOff + start, 0xB0, 0x01);
                bool byteLoad = (lea >= 4) && (BytesMatch(b, baseOff + lea - 4, 0x40, 0x0F, 0xB6) || BytesMatch(b, baseOff + lea - 4, 0x0F, 0xB6));

                if ((knownOne || byteLoad) &&
                    (extIdx == 0 || (b[baseOff + lea] == 0x44 && b[baseOff + compare - 1] == 0x41)) &&
                    b[baseOff + lea + extIdx] == 0x8D &&
                    (operand & 0xF8) == (0x40 | (idx << 3)) &&
                    (operand & 7) != 4 &&
                    firstPanel >= 0 && limit <= 0x7F &&
                    BytesMatch(b, baseOff + compare, 0x83, (byte)(0xF8 | idx), (byte)limit, 0x77))
                {
                    return new VisibilityDispatchInfo
                    {
                        Address = table.Address,
                        BranchBase = table.BranchBase,
                        EntrySize = table.EntrySize,
                        EndCodeOffset = table.EndCodeOffset,
                        IndexReg = table.IndexReg,
                        TableReg = table.TableReg,
                        TargetReg = table.TargetReg,
                        StartCodeOffset = start,
                        FirstPanel = firstPanel,
                        Count = limit + 1,
                        SplitMode = false
                    };
                }
            }

            // Split Windows leaf dispatch fallback
            if (offset < 49 || table.IndexReg != 1) return null;
            int sStart = offset - 13;
            int sCount = b[baseOff + offset - 3] + 1;
            int sFirstPanel = (sbyte)b[baseOff + offset - 6];
            JumpTableInfo other = ReadX64JumpTable(pe, code, offset - 31);
            if (!BytesMatch(b, baseOff + offset - 49, 0xF6, 0xC2, 0x01, 0x74, 0x1F) ||
                !BytesMatch(b, baseOff + sStart, 0x44, 0x0F, 0xB6, 0xC9, 0x41, 0x8D, 0x49) ||
                !BytesMatch(b, baseOff + offset - 5, 0x83, 0xF9, (byte)(sCount - 1), 0x77) ||
                sFirstPanel >= 0 || sCount > 128 ||
                other == null || other.Address != table.Address + (ulong)(sCount * table.EntrySize))
            {
                return null;
            }

            return new VisibilityDispatchInfo
            {
                Address = table.Address,
                BranchBase = table.BranchBase,
                EntrySize = table.EntrySize,
                EndCodeOffset = table.EndCodeOffset,
                IndexReg = table.IndexReg,
                TableReg = table.TableReg,
                TargetReg = table.TargetReg,
                StartCodeOffset = sStart,
                FirstPanel = -sFirstPanel,
                Count = sCount,
                SplitMode = true
            };
        }

        private static List<ulong> ReadJumpTargets(PeImage pe, PeSection rodata, JumpTableInfo table, ulong startVa, ulong endVa, int maxCount, out int tableFileOffset)
        {
            tableFileOffset = -1;
            if (table.Address < rodata.Address || table.Address >= rodata.Address + (ulong)rodata.Size)
                return null;

            int relOff = (int)(table.Address - rodata.Address);
            tableFileOffset = rodata.FileOffset + relOff;
            List<ulong> targets = new List<ulong>();
            int limit = Math.Min(relOff + maxCount * table.EntrySize, rodata.Size);
            for (int pos = relOff; pos + table.EntrySize <= limit; pos += table.EntrySize)
            {
                int disp = ReadInt32(pe.Data, rodata.FileOffset + pos);
                ulong target = (ulong)((long)table.BranchBase + (long)disp);
                if (target < startVa || target >= endVa) break;
                targets.Add(target);
            }
            return targets;
        }

        private static bool X64TargetReturnsTrue(PeImage pe, PeSection code, ulong targetVa, ulong funcStartVa, bool splitMode)
        {
            int off = (int)(targetVa - code.Address);
            if (off < 0 || off + 3 > code.Size) return false;
            int fOff = code.FileOffset + off;
            if (splitMode)
                return BytesMatch(pe.Data, fOff, 0xB0, 0x01, 0xC3);

            int fnOff = (int)(funcStartVa - code.Address);
            return pe.Data[fOff] == 0xC3 ||
                   BytesMatch(pe.Data, fOff, 0xB0, 0x01, 0xC3) ||
                   (fnOff >= 0 && BytesMatch(pe.Data, code.FileOffset + fnOff, 0x55, 0x48, 0x89, 0xE5) && BytesMatch(pe.Data, fOff, 0x5D, 0xC3));
        }

        private static void PatchExperimentSettings(PeImage pe, byte[] bytes)
        {
            const int maxPanels = 256;
            string[] titles = new string[] { "DESKTOP_EXPERIMENTS", "Build Overrides", "Developer Options" };
            PeSection code = pe.GetSection(".text", true);
            PeSection rodata = pe.GetSection(".rdata", false);

            HashSet<ulong>[] labelSets = new HashSet<ulong>[titles.Length];
            HashSet<ulong> allLabels = new HashSet<ulong>();
            for (int t = 0; t < titles.Length; t++)
            {
                labelSets[t] = new HashSet<ulong>();
                foreach (int h in FindBytePattern(bytes, rodata.FileOffset, rodata.Size, Encoding.UTF8.GetBytes(titles[t])))
                {
                    ulong va = rodata.Address + (ulong)h;
                    labelSets[t].Add(va);
                    allLabels.Add(va);
                }
            }

            List<CodeRef> refs = FindX64References(pe, code, allLabels);
            HashSet<ulong> checkedFuncs = new HashSet<ulong>();
            JumpTableInfo foundTable = null;
            int[] foundPanels = null;
            int titleCandidates = 0;

            foreach (CodeRef r in refs)
            {
                if (!labelSets[0].Contains(r.Target)) continue;
                FuncRange fn;
                if (!pe.TryLookupFunction(code, r.Start, r.End, 0, out fn)) continue;
                if (!checkedFuncs.Add(fn.Start)) continue;

                List<CodeRef> within = new List<CodeRef>();
                ulong firstTitleVa = ulong.MaxValue;
                foreach (CodeRef cr in refs)
                {
                    if (cr.Start >= fn.Start && cr.End <= fn.End)
                    {
                        within.Add(cr);
                        if (cr.Start < firstTitleVa) firstTitleVa = cr.Start;
                    }
                }

                List<CodeRef>[] branches = new List<CodeRef>[titles.Length];
                bool allPresent = true;
                for (int t = 0; t < titles.Length; t++)
                {
                    branches[t] = new List<CodeRef>();
                    foreach (CodeRef cr in within)
                        if (labelSets[t].Contains(cr.Target)) branches[t].Add(cr);
                    if (branches[t].Count == 0) { allPresent = false; break; }
                }
                if (!allPresent) continue;

                int startCode = (int)(fn.Start - code.Address);
                int firstTitleOff = (int)(firstTitleVa - code.Address);
                for (int off = startCode; off < firstTitleOff; off++)
                {
                    JumpTableInfo jt = ReadX64JumpTable(pe, code, off);
                    if (jt == null || jt.EndCodeOffset > firstTitleOff) continue;

                    int dummyOff;
                    List<ulong> entries = ReadJumpTargets(pe, rodata, jt, code.Address + (ulong)jt.EndCodeOffset, fn.End, maxPanels, out dummyOff);
                    if (entries == null || entries.Count == 0) continue;

                    int[] panels = new int[titles.Length];
                    HashSet<int> uniq = new HashSet<int>();
                    bool valid = true;
                    for (int t = 0; t < titles.Length; t++)
                    {
                        HashSet<int> idxs = new HashSet<int>();
                        foreach (CodeRef cr in branches[t])
                        {
                            ulong best = 0;
                            bool hasBest = false;
                            foreach (ulong e in entries)
                            {
                                if (e <= cr.Start && (!hasBest || e > best)) { best = e; hasBest = true; }
                            }
                            if (!hasBest) { idxs.Add(-1); continue; }
                            int firstIdx = entries.IndexOf(best);
                            int lastIdx = entries.LastIndexOf(best);
                            idxs.Add(firstIdx == lastIdx ? firstIdx : -1);
                        }
                        if (idxs.Count != 1) { valid = false; break; }
                        int pIdx = -1;
                        foreach (int x in idxs) pIdx = x;
                        if (pIdx < 0) { valid = false; break; }
                        panels[t] = pIdx;
                        uniq.Add(pIdx);
                    }

                    if (valid && uniq.Count == titles.Length)
                    {
                        titleCandidates++;
                        foundTable = jt;
                        foundPanels = panels;
                    }
                }
            }

            if (titleCandidates != 1 || foundTable == null)
                throw new InvalidDataException("Could not uniquely identify Phoenix settings panel titles.");

            int maxPanelIdx = Math.Max(foundPanels[0], Math.Max(foundPanels[1], foundPanels[2]));
            HashSet<ulong> nearby = new HashSet<ulong>();
            for (int c = maxPanelIdx + 1; c <= maxPanels; c++)
                nearby.Add(foundTable.Address + (ulong)(c * foundTable.EntrySize));

            int patchCount = 0;
            int patchDstOff = -1;
            int patchSrcOff = -1;
            int patchEntrySize = 4;

            foreach (CodeRef r in FindX64References(pe, code, nearby))
            {
                VisibilityDispatchInfo disp = ReadX64VisibilityDispatch(pe, code, (int)(r.Start - code.Address));
                if (disp == null || disp.Address != r.Target || disp.Count > maxPanels) continue;

                int expIdx = foundPanels[0] - disp.FirstPanel;
                int buildIdx = foundPanels[1] - disp.FirstPanel;
                int devIdx = foundPanels[2] - disp.FirstPanel;
                if (expIdx < 0 || expIdx >= disp.Count || buildIdx < 0 || buildIdx >= disp.Count || devIdx < 0 || devIdx >= disp.Count)
                    continue;

                FuncRange range;
                ulong dispStartVa = code.Address + (ulong)disp.StartCodeOffset;
                ulong dispEndVa = code.Address + (ulong)disp.EndCodeOffset;
                if (!pe.TryLookupFunction(code, dispStartVa, dispEndVa, 0, out range))
                {
                    range = new FuncRange
                    {
                        Start = dispStartVa > code.Address + 128UL ? dispStartVa - 128UL : code.Address,
                        End = Math.Min(code.Address + (ulong)code.Size, dispEndVa + 128UL)
                    };
                }

                int tableFileOff;
                List<ulong> entries = ReadJumpTargets(pe, rodata, disp, range.Start, range.End, disp.Count, out tableFileOff);
                if (entries == null || entries.Count != disp.Count || tableFileOff < 0) continue;

                HashSet<ulong> restricted = new HashSet<ulong>();
                if (!X64TargetReturnsTrue(pe, code, entries[buildIdx], range.Start, disp.SplitMode))
                    restricted.Add(entries[buildIdx]);
                if (!X64TargetReturnsTrue(pe, code, entries[devIdx], range.Start, disp.SplitMode))
                    restricted.Add(entries[devIdx]);
                if (restricted.Count == 0) continue;

                int firstVisibleIdx = -1;
                HashSet<ulong> visible = new HashSet<ulong>();
                for (int i = 0; i < entries.Count; i++)
                {
                    if (i == expIdx) continue;
                    if (X64TargetReturnsTrue(pe, code, entries[i], range.Start, disp.SplitMode))
                    {
                        visible.Add(entries[i]);
                        if (firstVisibleIdx < 0) firstVisibleIdx = i;
                    }
                }
                if (firstVisibleIdx < 0) continue;

                if (restricted.Contains(entries[expIdx]) || visible.Contains(entries[expIdx]))
                {
                    patchCount++;
                    patchDstOff = tableFileOff + expIdx * disp.EntrySize;
                    patchSrcOff = tableFileOff + firstVisibleIdx * disp.EntrySize;
                    patchEntrySize = disp.EntrySize;
                }
            }

            if (patchCount != 1)
                throw new InvalidDataException("Could not uniquely identify Phoenix Experiments visibility table.");

            Buffer.BlockCopy(bytes, patchSrcOff, bytes, patchDstOff, patchEntrySize);
        }

        // ==================== COM SHELL SHORTCUT WITH AUMID ====================

        [StructLayout(LayoutKind.Sequential, Pack = 4)]
        private struct PROPERTYKEY
        {
            public Guid fmtid;
            public uint pid;
        }

        [StructLayout(LayoutKind.Explicit, Size = 24)]
        private struct PROPVARIANT
        {
            [FieldOffset(0)]
            public ushort vt;
            [FieldOffset(8)]
            public IntPtr p;
        }

        [ComImport, Guid("00021401-0000-0000-C000-000000000046")]
        private class ShellLinkCom { }

        [ComImport, Guid("000214F9-0000-0000-C000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IShellLinkW
        {
            void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszFile, int cchMaxPath, IntPtr pfd, uint fFlags);
            void GetIDList(out IntPtr ppidl);
            void SetIDList(IntPtr pidl);
            void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszName, int cchMaxName);
            void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string pszName);
            void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszDir, int cchMaxPath);
            void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string pszDir);
            void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszArgs, int cchMaxPath);
            void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string pszArgs);
            void GetHotkey(out ushort pwHotkey);
            void SetHotkey(ushort wHotkey);
            void GetShowCmd(out int piShowCmd);
            void SetShowCmd(int iShowCmd);
            void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszIconPath, int cchIconPath, out int piIcon);
            void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string pszIconPath, int iIcon);
            void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string pszPathRel, uint dwReserved);
            void Resolve(IntPtr hwnd, uint fFlags);
            void SetPath([MarshalAs(UnmanagedType.LPWStr)] string pszFile);
        }

        [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IPropertyStore
        {
            int GetCount(out uint c);
            int GetAt(uint i, out PROPERTYKEY k);
            int GetValue([In] ref PROPERTYKEY k, out PROPVARIANT v);
            int SetValue([In] ref PROPERTYKEY k, [In] ref PROPVARIANT v);
            int Commit();
        }

        private static void CreateAumidShortcut(string lnkPath, string target, string workDir, string iconPath, string description, string aumid)
        {
            Exception threadEx = null;
            Thread t = new Thread(delegate()
            {
                try
                {
                    IShellLinkW sl = (IShellLinkW)new ShellLinkCom();
                    sl.SetPath(target);
                    sl.SetWorkingDirectory(workDir);
                    sl.SetIconLocation(iconPath, 0);
                    sl.SetDescription(description);

                    IPropertyStore ps = (IPropertyStore)sl;
                    PROPERTYKEY key = new PROPERTYKEY
                    {
                        fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"),
                        pid = 5
                    };
                    PROPVARIANT val = new PROPVARIANT
                    {
                        vt = 31,
                        p = Marshal.StringToCoTaskMemUni(aumid)
                    };
                    try
                    {
                        Marshal.ThrowExceptionForHR(ps.SetValue(ref key, ref val));
                        Marshal.ThrowExceptionForHR(ps.Commit());
                    }
                    finally
                    {
                        Marshal.FreeCoTaskMem(val.p);
                    }

                    ((IPersistFile)sl).Save(lnkPath, true);
                }
                catch (Exception ex)
                {
                    threadEx = ex;
                }
            });
            t.SetApartmentState(ApartmentState.STA);
            t.Start();
            t.Join();
            if (threadEx != null) throw threadEx;
        }

        // ==================== EMBEDDED QUEST COMPLETER PLUGIN ====================

        private const string QuestCompleterPluginSource = @"// @description Floating Quest Completer in the Quests tab (runs in background, no focus needed)
// @version 1.4.0
// @author local
// @permissions discord

const SUPPORTED = [""PLAY_ON_DESKTOP"", ""PLAY_ACTIVITY""];
const LOADED_AT = Date.now();

let panel = null;
let running = false;
let stopRequested = false;
let statusText = ""Accept a quest, then click Complete Quests. Works out of focus."";
let savedPos = null;
let openChannelId = null;

phoenix.settings.define({
  openNow: {
    type: ""button"",
    title: ""Open Quest Completer Panel"",
    description: ""Opens the floating panel now (or press Alt+Q)"",
    onPress() { openPanel(); },
  },
});

function findSupportedTask(tasks) {
  const keys = Object.keys(tasks || {});
  return keys.find(k => k.startsWith(""WATCH_VIDEO"")) ?? SUPPORTED.find(k => tasks[k] != null) ?? null;
}

function sections() {
  return [
    { type: ""text"", text: statusText },
    {
      type: ""buttons"",
      align: ""spread"",
      buttons: running
        ? [{ label: ""Stop"", danger: true, onPress: () => { stopRequested = true; setStatus(""Stopping...""); } }]
        : [{ label: ""Complete Quests"", primary: true, onPress: () => { runCompleter(); } }],
    },
  ];
}

function setStatus(text) {
  statusText = text;
  if (panel) panel.update({ title: ""Quest Completer"", sections: sections() });
}

function openPanel() {
  openChannelId = phoenix.here?.()?.channelId ?? null;
  if (panel) {
    panel.update({ title: ""Quest Completer"", sections: sections() });
    return;
  }
  const win = phoenix.ui.windowSize?.();
  const x = savedPos ? savedPos.x : (win ? Math.max(20, win.width - 300) : 20);
  const y = savedPos ? savedPos.y : (win ? Math.max(60, win.height - 170) : 80);
  panel = phoenix.ui.showFloatingPanel({
    title: ""Quest Completer"",
    width: 280,
    drag: ""panel"",
    x,
    y,
    sections: sections(),
    onMove(nx, ny) { savedPos = { x: nx, y: ny }; },
    onClose() { panel = null; },
  });
  watchLeave();
}

async function watchLeave() {
  while (panel) {
    await phoenix.sleep(1000);
    if (!panel || running) continue;
    const cur = phoenix.here?.()?.channelId ?? null;
    if (cur && cur !== openChannelId) {
      closePanel();
      return;
    }
  }
}

function closePanel() {
  if (!panel) return;
  panel.close();
  panel = null;
}

async function runCompleter() {
  if (running) return;
  running = true;
  stopRequested = false;
  setStatus(""Checking enrolled quests..."");

  try {
    const resp = await phoenix.discord.get(""/quests/@me"");
    if (!resp.ok) throw new Error(`GET /quests/@me failed (${resp.status})`);
    const { quests = [] } = resp.json();

    const enrolled = quests.filter(q =>
      q.user_status?.enrolled_at
      && !q.user_status?.completed_at
      && new Date(q.config.expires_at).getTime() > Date.now()
    );

    const active = enrolled.filter(q => {
      const tasks = (q.config.task_config ?? q.config.task_config_v2)?.tasks ?? {};
      return findSupportedTask(tasks) != null;
    });

    if (!active.length) {
      running = false;
      const skipped = enrolled.map(q => {
        const tasks = Object.keys((q.config.task_config ?? q.config.task_config_v2)?.tasks ?? {}).join("","");
        return `${q.config.messages?.quest_name ?? q.id} [${tasks}]`;
      });
      const msg = skipped.length
        ? `Unsupported enrolled quests: ${skipped.join(""; "")}`
        : ""No enrolled uncompleted quests found."";
      setStatus(msg);
      phoenix.log.info(msg);
      return;
    }

    let dmChannelId = phoenix.here?.()?.channelId ?? null;
    if (!dmChannelId && active.some(q => findSupportedTask((q.config.task_config ?? q.config.task_config_v2)?.tasks) === ""PLAY_ACTIVITY"")) {
      const chResp = await phoenix.discord.get(""/users/@me/channels"");
      if (chResp.ok) dmChannelId = chResp.json()?.[0]?.id ?? null;
    }

    for (const q of active) {
      if (stopRequested) break;
      const cfg = q.config.task_config ?? q.config.task_config_v2;
      const task = findSupportedTask(cfg.tasks);
      const needed = cfg.tasks[task].target;
      let done = q.user_status?.progress?.[task]?.value ?? 0;
      const name = q.config.messages?.quest_name ?? q.id;
      setStatus(`${name} (${task}): ${Math.floor(done)}/${needed}s — safe to alt-tab`);

      if (task.startsWith(""WATCH_VIDEO"")) {
        const speed = 7;
        let completed = false;
        while (done < needed && !stopRequested) {
          await phoenix.sleep(Math.min(speed, needed - done) * 1000);
          if (stopRequested) break;
          const ts = Math.min(needed, done + speed + Math.random());
          const r = await phoenix.discord.post(`/quests/${q.id}/video-progress`, { timestamp: ts });
          if (!r.ok) throw new Error(`video-progress failed (${r.status}): ${r.text()}`);
          const data = r.json();
          completed = data.completed_at != null;
          done = Math.min(needed, done + speed);
          setStatus(`${name}: ${Math.floor(done)}/${needed}s — safe to alt-tab`);
        }
        if (!completed && !stopRequested) {
          await phoenix.discord.post(`/quests/${q.id}/video-progress`, { timestamp: needed });
        }
      } else {
        const appId = q.config.application?.id ?? cfg.tasks[task].applications?.[0]?.id;
        const body = task === ""PLAY_ON_DESKTOP""
          ? { application_id: appId, terminal: false }
          : { stream_key: `call:${dmChannelId ?? q.id}:1`, terminal: false };
        while (done < needed && !stopRequested) {
          const r = await phoenix.discord.post(`/quests/${q.id}/heartbeat`, body);
          if (!r.ok) throw new Error(`heartbeat failed (${r.status}): ${r.text()}`);
          const data = r.json();
          done = data.progress?.[task]?.value ?? done;
          setStatus(`${name}: ${Math.floor(done)}/${needed}s — safe to alt-tab`);
          if (done >= needed) break;
          await phoenix.sleep(20000);
        }
        if (!stopRequested) {
          await phoenix.discord.post(`/quests/${q.id}/heartbeat`, { ...body, terminal: true });
        }
      }

      if (!stopRequested) {
        phoenix.log.info(`Completed quest: ${name}`);
        phoenix.ui.notify({ title: ""Quest Completed"", body: name });
      }
    }

    running = false;
    setStatus(stopRequested ? ""Stopped."" : ""All supported quests completed."");
  } catch (err) {
    running = false;
    phoenix.log.error(String(err));
    setStatus(`Error: ${String(err)}`);
  }
}

phoenix.discord.onResponse(
  { method: ""GET"", pathPrefix: ""/quests/@me"", pathSuffix: ""/@me"" },
  () => {
    if (Date.now() - LOADED_AT < 5000) return;
    openPanel();
  }
);

phoenix.discord.onResponse(
  { method: ""GET"", pathPrefix: ""/quests/claimed-quests"" },
  () => { openPanel(); }
);

phoenix.discord.onResponse(
  { method: ""POST"", pathPrefix: ""/quests/"", pathIncludes: ""/enroll"" },
  () => { openPanel(); }
);

for (const prefix of [""/channels/"", ""/users/@me/relationships"", ""/guilds/""]) {
  phoenix.discord.onRequest(
    { method: ""GET"", pathPrefix: prefix },
    () => { if (!running) closePanel(); }
  );
}

phoenix.ui.addShortcut?.({
  key: ""q"",
  alt: true,
  run() { panel ? closePanel() : openPanel(); },
});

phoenix.commands.register({
  name: ""quests"",
  description: ""Toggle the floating Quest Completer panel"",
  execute() { panel ? closePanel() : openPanel(); },
});

phoenix.onUnload(() => {
  stopRequested = true;
  closePanel();
});
";
    }
}
