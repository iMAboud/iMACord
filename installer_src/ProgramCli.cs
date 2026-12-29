using System;
using System.Collections.Generic;
using System.IO;

namespace VencordInstaller
{
    public class ProgramCli
    {
        public static int Main(string[] args)
        {
            Console.Title = "iMCord Installer CLI (" + BuildInfo.Version + ")";

            UpdaterCore.ConfigureNetworking();
            StartupOptions startupOpts = UpdaterCore.ParseStartupOptions(args);
            UpdaterCore.RunStartupCleanup(startupOpts);

            bool flagInstall = false;
            bool flagRepair = false;
            bool flagUninstall = false;
            bool flagInstallOpenAsar = false;
            bool flagUninstallOpenAsar = false;
            bool flagInstallPhoenix = false;
            bool flagPhoenixShortcuts = false;
            bool flagPhoenixOptimizeGpu = false;
            bool flagHelp = false;
            bool flagVersion = false;

            string branchArg = "";
            string locationArg = "";
            string gpuModeArg = "balanced";

            List<string> cliArgs = startupOpts.ForwardedArgs;
            for (int i = 0; i < cliArgs.Count; i++)
            {
                string a = cliArgs[i].TrimStart('-').ToLowerInvariant();
                if (a == "install") flagInstall = true;
                else if (a == "repair") flagRepair = true;
                else if (a == "uninstall") flagUninstall = true;
                else if (a == "install-openasar") flagInstallOpenAsar = true;
                else if (a == "uninstall-openasar") flagUninstallOpenAsar = true;
                else if (a == "install-phoenix") flagInstallPhoenix = true;
                else if (a == "phoenix-shortcuts") flagPhoenixShortcuts = true;
                else if (a == "phoenix-optimize-gpu" || a == "optimize-gpu") flagPhoenixOptimizeGpu = true;
                else if (a == "gpu-mode" && i + 1 < cliArgs.Count) { gpuModeArg = cliArgs[++i].ToLowerInvariant(); }
                else if (a == "help" || a == "h" || a == "?") flagHelp = true;
                else if (a == "version" || a == "v") flagVersion = true;
                else if (a == "branch" && i + 1 < cliArgs.Count) { branchArg = cliArgs[++i].ToLowerInvariant(); }
                else if (a == "location" && i + 1 < cliArgs.Count) { locationArg = cliArgs[++i]; }
            }

            if (flagHelp)
            {
                PrintHelp();
                return 0;
            }

            if (flagVersion)
            {
                Console.WriteLine("iMCord Installer CLI (" + BuildInfo.Version + ")");
                Console.WriteLine("Features: Auto-Updater, Custom Plugins & In-App Plugin Manager");
                return 0;
            }

            if (!string.IsNullOrEmpty(startupOpts.UpdatedFrom))
            {
                Console.ForegroundColor = ConsoleColor.Green;
                Console.WriteLine("[Updater] Updated from " + startupOpts.UpdatedFrom + " to " + BuildInfo.Version + ".");
                Console.ResetColor();
            }

            bool hasActionFlag = flagInstall || flagRepair || flagUninstall || flagInstallOpenAsar || flagUninstallOpenAsar || flagInstallPhoenix || flagPhoenixShortcuts || flagPhoenixOptimizeGpu;
            bool needsUpdateSync = !startupOpts.NoUpdate &&
                                   (startupOpts.UpdateOnly || flagInstall || flagRepair || !hasActionFlag);

            UpdateSyncResult syncResult = null;
            if (needsUpdateSync)
            {
                syncResult = RunCliSync(startupOpts);
                if (syncResult != null && syncResult.Relaunched)
                    return syncResult.RelaunchExitCode;
            }

            if (startupOpts.UpdateOnly)
            {
                if (syncResult != null && syncResult.Success)
                {
                    Console.ForegroundColor = ConsoleColor.Green;
                    Console.WriteLine("[SUCCESS] Installer and payload are up to date (" + (syncResult.RemoteVersion ?? BuildInfo.Version) + ").");
                    Console.ResetColor();
                    return 0;
                }
                Console.ForegroundColor = ConsoleColor.Yellow;
                Console.WriteLine("[NOTICE] Could not complete online update: " + (syncResult != null ? syncResult.ErrorMessage : "Offline"));
                Console.ResetColor();
                return 1;
            }

            if (flagInstallPhoenix || flagPhoenixShortcuts || flagPhoenixOptimizeGpu)
            {
                Action<string> phoenixLog = delegate(string s)
                {
                    Console.WriteLine(" -> " + s);
                };
                try
                {
                    if (flagInstallPhoenix)
                    {
                        Console.ForegroundColor = ConsoleColor.Cyan;
                        Console.WriteLine("Installing & patching Discord Phoenix + Sunbird (original Discord untouched)...");
                        Console.ResetColor();
                        PhoenixCore.InstallAndPatchPhoenix(phoenixLog, true);
                        Console.ForegroundColor = ConsoleColor.Green;
                        Console.WriteLine("Successfully installed Discord Phoenix + Sunbird!");
                        Console.ResetColor();
                    }
                    else if (flagPhoenixOptimizeGpu)
                    {
                        Console.ForegroundColor = ConsoleColor.Cyan;
                        Console.WriteLine("Auto-detecting GPU hardware and optimizing Discord Phoenix...");
                        Console.ResetColor();
                        GpuProfile gpu = PhoenixCore.OptimizePhoenixForGpu(phoenixLog, gpuModeArg);
                        Console.ForegroundColor = ConsoleColor.Green;
                        Console.WriteLine("Successfully optimized Discord Phoenix for " + gpu.Name + " (" + gpu.VideoCodec + ")!");
                        Console.ResetColor();
                    }
                    else if (flagPhoenixShortcuts)
                    {
                        PhoenixCore.CreatePhoenixShortcuts(phoenixLog);
                        Console.ForegroundColor = ConsoleColor.Green;
                        Console.WriteLine("Successfully restored Discord Phoenix shortcuts!");
                        Console.ResetColor();
                    }
                    return 0;
                }
                catch (Exception ex)
                {
                    Console.ForegroundColor = ConsoleColor.Red;
                    Console.WriteLine("Operation failed: " + ex.Message);
                    Console.ResetColor();
                    return 1;
                }
            }

            List<DiscordInstall> discords = InstallerCore.FindDiscords();

            if (!string.IsNullOrEmpty(locationArg))
            {
                DiscordInstall custom = InstallerCore.ParseDiscord(locationArg, branchArg);
                if (custom != null)
                {
                    discords.Insert(0, custom);
                }
                else
                {
                    Console.ForegroundColor = ConsoleColor.Red;
                    Console.WriteLine("Error: Specified location is not a valid Discord install: " + locationArg);
                    Console.ResetColor();
                    return 1;
                }
            }

            if (!hasActionFlag)
            {
                return RunInteractive(discords, syncResult);
            }

            DiscordInstall target = SelectTargetByBranch(discords, branchArg);
            if (target == null)
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine("Error: No valid Discord installation found.");
                Console.ResetColor();
                return 1;
            }

            Action<string> log = delegate(string s)
            {
                Console.WriteLine(" -> " + s);
            };

            try
            {
                if (flagInstall || flagRepair)
                {
                    Console.ForegroundColor = ConsoleColor.Cyan;
                    Console.WriteLine("Installing iMCord to: " + target.BasePath);
                    Console.ResetColor();
                    InstallerCore.Install(target, syncResult, log);
                    Console.ForegroundColor = ConsoleColor.Green;
                    Console.WriteLine("Successfully installed iMCord!");
                    Console.ResetColor();
                }
                else if (flagUninstall)
                {
                    Console.ForegroundColor = ConsoleColor.Cyan;
                    Console.WriteLine("Uninstalling iMCord from: " + target.BasePath);
                    Console.ResetColor();
                    InstallerCore.Uninstall(target, log);
                    Console.ForegroundColor = ConsoleColor.Green;
                    Console.WriteLine("Successfully uninstalled iMCord!");
                    Console.ResetColor();
                }
                else if (flagInstallOpenAsar)
                {
                    Console.ForegroundColor = ConsoleColor.Cyan;
                    Console.WriteLine("Installing OpenAsar to: " + target.BasePath);
                    Console.ResetColor();
                    InstallerCore.InstallOpenAsar(target, log);
                    Console.ForegroundColor = ConsoleColor.Green;
                    Console.WriteLine("Successfully installed OpenAsar!");
                    Console.ResetColor();
                }
                else if (flagUninstallOpenAsar)
                {
                    Console.ForegroundColor = ConsoleColor.Cyan;
                    Console.WriteLine("Uninstalling OpenAsar from: " + target.BasePath);
                    Console.ResetColor();
                    InstallerCore.UninstallOpenAsar(target, log);
                    Console.ForegroundColor = ConsoleColor.Green;
                    Console.WriteLine("Successfully uninstalled OpenAsar!");
                    Console.ResetColor();
                }
                return 0;
            }
            catch (Exception ex)
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine("Operation failed: " + ex.Message);
                Console.ResetColor();
                return 1;
            }
        }

        private static UpdateSyncResult RunCliSync(StartupOptions startupOpts)
        {
            string lastMessage = null;
            int lastPctBucket = -1;

            UpdateSyncResult res = UpdaterCore.RunSyncBlocking(
                false,
                startupOpts,
                delegate(UpdateProgress prog)
                {
                    if (prog == null) return;
                    int pctBucket = prog.Percent / 20;
                    if (string.Equals(lastMessage, prog.Message, StringComparison.Ordinal) && pctBucket == lastPctBucket)
                        return;

                    if (prog.Stage == UpdateStage.SelfUpdating || prog.Stage == UpdateStage.SyncingPayload)
                    {
                        if (pctBucket == lastPctBucket && lastMessage != null && lastMessage.StartsWith(prog.Stage == UpdateStage.SelfUpdating ? "Updating" : "Syncing"))
                            return;
                    }

                    lastMessage = prog.Message;
                    lastPctBucket = pctBucket;
                    Console.WriteLine(" [Updater] " + prog.Message);
                },
                new UpdateCancellation()
            );

            if (res != null && res.Offline && !startupOpts.NoUpdate)
            {
                Console.ForegroundColor = ConsoleColor.Yellow;
                Console.WriteLine(" [Updater] Offline fallback active (using bundled payload).");
                Console.ResetColor();
            }

            return res;
        }

        private static int RunInteractive(List<DiscordInstall> discords, UpdateSyncResult syncResult)
        {
            Console.ForegroundColor = ConsoleColor.Cyan;
            Console.WriteLine("==================================================");
            Console.WriteLine("              iMCord INSTALLER (CLI)");
            Console.WriteLine("    Version: " + BuildInfo.Version + " | Custom Plugins");
            Console.WriteLine("==================================================");
            Console.ResetColor();
            Console.WriteLine();

            if (discords.Count == 0)
            {
                Console.ForegroundColor = ConsoleColor.Yellow;
                Console.WriteLine("No Discord installations auto-detected in %LOCALAPPDATA%.");
                Console.ResetColor();
                Console.Write("Enter custom Discord installation directory (or press Enter to cancel): ");
                string custom = Console.ReadLine();
                if (string.IsNullOrEmpty(custom)) return 1;

                DiscordInstall di = InstallerCore.ParseDiscord(custom);
                if (di == null)
                {
                    Console.ForegroundColor = ConsoleColor.Red;
                    Console.WriteLine("Invalid Discord directory.");
                    Console.ResetColor();
                    return 1;
                }
                discords.Add(di);
            }

            Console.WriteLine("Detected Discord Installations:");
            for (int i = 0; i < discords.Count; i++)
            {
                DiscordInstall d = discords[i];
                Console.ForegroundColor = d.IsPatched ? ConsoleColor.Green : ConsoleColor.White;
                Console.WriteLine(string.Format("  [{0}] {1} ({2}){3}", i + 1, d.Name, d.BasePath, d.IsPatched ? " [iMCord Installed]" : ""));
            }
            Console.WriteLine(string.Format("  [{0}] Custom Location", discords.Count + 1));
            Console.ResetColor();
            Console.WriteLine();

            Console.Write("Select Discord install [1-" + (discords.Count + 1) + "]: ");
            string selStr = Console.ReadLine();
            int selIdx;
            if (!int.TryParse(selStr, out selIdx) || selIdx < 1 || selIdx > discords.Count + 1)
            {
                Console.WriteLine("Invalid selection.");
                return 1;
            }

            DiscordInstall selectedDiscord = null;
            if (selIdx == discords.Count + 1)
            {
                Console.Write("Enter path to Discord install: ");
                string customPath = Console.ReadLine();
                selectedDiscord = InstallerCore.ParseDiscord(customPath);
                if (selectedDiscord == null)
                {
                    Console.ForegroundColor = ConsoleColor.Red;
                    Console.WriteLine("Error: Invalid Discord path.");
                    Console.ResetColor();
                    return 1;
                }
            }
            else
            {
                selectedDiscord = discords[selIdx - 1];
            }

            Console.WriteLine();
            Console.WriteLine("What would you like to do?");
            Console.WriteLine("  [1] Install iMCord");
            Console.WriteLine("  [2] Reinstall / Repair iMCord");
            Console.WriteLine("  [3] Uninstall iMCord");
            Console.WriteLine("  [4] Install OpenAsar");
            Console.WriteLine("  [5] Uninstall OpenAsar");
            Console.WriteLine("  [6] Install & Patch Discord Phoenix + Sunbird");
            Console.WriteLine("  [7] Restore Phoenix Shortcuts (Desktop & Start Menu)");
            Console.WriteLine("  [8] Auto-Optimize Phoenix GPU & Codecs");
            Console.WriteLine("  [9] Quit");
            Console.WriteLine();

            Console.Write("Choice [1-9]: ");
            string actStr = Console.ReadLine();
            int action;
            if (!int.TryParse(actStr, out action) || action < 1 || action > 9)
            {
                Console.WriteLine("Invalid choice.");
                return 1;
            }

            if (action == 9)
            {
                Console.WriteLine("Cancelled.");
                return 0;
            }

            Action<string> log = delegate(string s)
            {
                Console.WriteLine(" -> " + s);
            };

            Console.WriteLine();

            try
            {
                switch (action)
                {
                    case 1:
                    case 2:
                        Console.ForegroundColor = ConsoleColor.Cyan;
                        Console.WriteLine("Installing custom iMCord to: " + selectedDiscord.BasePath);
                        Console.ResetColor();
                        InstallerCore.Install(selectedDiscord, syncResult, log);
                        Console.ForegroundColor = ConsoleColor.Green;
                        Console.WriteLine("\n[SUCCESS] iMCord installed successfully!");
                        Console.WriteLine("Restart Discord to use your custom plugins.");
                        Console.ResetColor();
                        break;
                    case 3:
                        Console.ForegroundColor = ConsoleColor.Cyan;
                        Console.WriteLine("Uninstalling iMCord from: " + selectedDiscord.BasePath);
                        Console.ResetColor();
                        InstallerCore.Uninstall(selectedDiscord, log);
                        Console.ForegroundColor = ConsoleColor.Green;
                        Console.WriteLine("\n[SUCCESS] iMCord uninstalled successfully!");
                        Console.ResetColor();
                        break;
                    case 4:
                        Console.ForegroundColor = ConsoleColor.Cyan;
                        Console.WriteLine("Installing OpenAsar to: " + selectedDiscord.BasePath);
                        Console.ResetColor();
                        InstallerCore.InstallOpenAsar(selectedDiscord, log);
                        Console.ForegroundColor = ConsoleColor.Green;
                        Console.WriteLine("\n[SUCCESS] OpenAsar installed successfully!");
                        Console.ResetColor();
                        break;
                    case 5:
                        Console.ForegroundColor = ConsoleColor.Cyan;
                        Console.WriteLine("Uninstalling OpenAsar from: " + selectedDiscord.BasePath);
                        Console.ResetColor();
                        InstallerCore.UninstallOpenAsar(selectedDiscord, log);
                        Console.ForegroundColor = ConsoleColor.Green;
                        Console.WriteLine("\n[SUCCESS] OpenAsar uninstalled successfully!");
                        Console.ResetColor();
                        break;
                    case 6:
                        Console.ForegroundColor = ConsoleColor.Cyan;
                        Console.WriteLine("Installing & patching Discord Phoenix + Sunbird...");
                        Console.ResetColor();
                        PhoenixCore.InstallAndPatchPhoenix(log, true);
                        Console.ForegroundColor = ConsoleColor.Green;
                        Console.WriteLine("\n[SUCCESS] Discord Phoenix + Sunbird installed!");
                        Console.ResetColor();
                        break;
                    case 7:
                        PhoenixCore.CreatePhoenixShortcuts(log);
                        Console.ForegroundColor = ConsoleColor.Green;
                        Console.WriteLine("\n[SUCCESS] Phoenix shortcuts restored!");
                        Console.ResetColor();
                        break;
                    case 8:
                        Console.ForegroundColor = ConsoleColor.Cyan;
                        Console.WriteLine("Auto-detecting GPU hardware and optimizing Discord Phoenix...");
                        Console.ResetColor();
                        GpuProfile gpu = PhoenixCore.OptimizePhoenixForGpu(log, "balanced");
                        Console.ForegroundColor = ConsoleColor.Green;
                        Console.WriteLine("\n[SUCCESS] Optimized Discord Phoenix for " + gpu.Name + " (" + gpu.VideoCodec + ")!");
                        Console.ResetColor();
                        break;
                }
                return 0;
            }
            catch (Exception ex)
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine("\n[FAILED] " + ex.Message);
                Console.ResetColor();
                return 1;
            }
            finally
            {
                Console.WriteLine("\nPress Enter to exit...");
                Console.ReadLine();
            }
        }

        private static DiscordInstall SelectTargetByBranch(List<DiscordInstall> discords, string branch)
        {
            if (discords.Count == 0) return null;
            if (string.IsNullOrEmpty(branch) || branch == "auto")
            {
                foreach (string b in new string[] { "stable", "ptb", "canary", "dev" })
                {
                    foreach (DiscordInstall d in discords)
                    {
                        if (string.Equals(d.Branch, b, StringComparison.OrdinalIgnoreCase))
                            return d;
                    }
                }
                return discords[0];
            }

            foreach (DiscordInstall d in discords)
            {
                if (string.Equals(d.Branch, branch, StringComparison.OrdinalIgnoreCase))
                    return d;
            }
            return null;
        }

        private static void PrintHelp()
        {
            Console.WriteLine("Usage: iMCordCLI.exe [options]");
            Console.WriteLine();
            Console.WriteLine("Options:");
            Console.WriteLine("  -install               Install iMCord (auto-updates first)");
            Console.WriteLine("  -repair                Repair / Reinstall iMCord (auto-updates first)");
            Console.WriteLine("  -uninstall             Uninstall iMCord");
            Console.WriteLine("  -update                Check and apply installer/payload updates only");
            Console.WriteLine("  -no-update             Skip online update check and use bundled payload");
            Console.WriteLine("  -force-update          Force update check even on local dev builds");
            Console.WriteLine("  -install-openasar      Install OpenAsar");
            Console.WriteLine("  -uninstall-openasar    Uninstall OpenAsar");
            Console.WriteLine("  -install-phoenix       Install & patch standalone Discord Phoenix + Sunbird");
            Console.WriteLine("  -phoenix-optimize-gpu  Auto-detect GPU and tune Phoenix codecs, plugins & prefs");
            Console.WriteLine("  -gpu-mode <mode>       GPU tuning profile [balanced|ultra|low-gpu]");
            Console.WriteLine("  -phoenix-shortcuts     Restore Desktop & Start Menu shortcuts for Phoenix");
            Console.WriteLine("  -branch <branch>       The branch of Discord [auto|stable|ptb|canary|dev]");
            Console.WriteLine("  -location <dir>        Custom location of the Discord install");
            Console.WriteLine("  -version               View program version");
            Console.WriteLine("  -help                  View usage instructions");
            Console.WriteLine();
        }
    }
}
