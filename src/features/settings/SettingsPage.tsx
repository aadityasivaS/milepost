import { useRef, useState } from "react";
import { Download, ShieldCheck, SlidersHorizontal, Sparkles, Trash2, Upload } from "lucide-react";
import { useArchive } from "@/app/providers";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { Switch } from "@/components/liquid-glass/controls/Switch";
import { downloadBackupJson, readJsonFile } from "@/data/backup/backupService";

export function SettingsPage() {
  const {
    geekMode,
    setGeekMode,
    places,
    journeys,
    placeVisits,
    exportArchive,
    importArchive,
    loadDemoArchive,
    clearAllData,
    showToast,
  } = useArchive();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<"replace" | "merge">("replace");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleExport = async () => {
    const backup = await exportArchive();
    downloadBackupJson(backup);
    showToast("Backup JSON downloaded.", "success");
  };

  const handleImportFile = async (file: File) => {
    setStatusMessage(null);
    try {
      const parsed = await readJsonFile(file);
      const imported = await importArchive(parsed, importMode);
      showToast(
        `Restored ${imported.journeys.length} journeys and ${imported.places.length} places.`,
        "success"
      );
      setStatusMessage(
        `Import succeeded (${imported.journeys.length} journeys, ${imported.places.length} places).`
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Invalid backup JSON file.";
      showToast("Import failed — existing data untouched.", "error");
      setStatusMessage(`Import rejected: ${message}`);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto rounded-[24px] border border-[#95B2B0]/25 p-5"
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#95B2B0]">
          Preferences &amp; archive
        </p>
        <h1 className="font-editorial text-3xl font-normal tracking-tight text-[#F0F4F8]">
          Settings
        </h1>
      </GlassCard>

      {/* Local-first privacy notice */}
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto flex items-start gap-3 rounded-[24px] border border-[#C6EBBE]/30 p-5"
      >
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#C6EBBE]" />
        <div className="text-sm text-[#F0F4F8]">
          <h2 className="font-medium">Local browser storage only</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#95B2B0]">
            All journeys, places, visit history and preferences are stored locally in this browser profile via IndexedDB. Nothing is sent to a remote server, and no account or API key is required.
          </p>
        </div>
      </GlassCard>

      {/* Geek Mode */}
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto flex items-center justify-between gap-4 rounded-[24px] border border-[#95B2B0]/25 p-5"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-medium text-[#F0F4F8]">
            <SlidersHorizontal className="size-4 text-[#C6EBBE]" />
            Geek Mode
          </div>
          <p className="text-xs text-[#95B2B0]">
            Reveal optional aircraft, railway, road trip and vessel fields, plus technical rankings in Statistics and Wrapped. Turning this off never deletes saved metadata.
          </p>
        </div>
        <Switch
          checked={geekMode}
          onChange={(checked) => void setGeekMode(checked)}
          label="Geek Mode"
          size="md"
          color="#334195"
          theme="dark"
        />
      </GlassCard>

      {/* Backup & restore */}
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto space-y-4 rounded-[24px] border border-[#95B2B0]/25 p-5"
      >
        <div>
          <h2 className="font-editorial text-2xl text-[#F0F4F8]">Backup &amp; restore</h2>
          <p className="mt-1 text-xs text-[#95B2B0]">
            Currently storing {journeys.length} journeys, {places.length} places and {placeVisits.length} visit records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <GlassButton
            size="lg"
            material="tinted"
            className="bg-[#020887] text-[#F0F4F8]"
            icon={<Download />}
            onClick={() => void handleExport()}
          >
            Export JSON backup
          </GlassButton>

          <GlassSelect
            label={<span className="sr-only">Import mode</span>}
            value={importMode}
            onValueChange={(v) => setImportMode((v as "replace" | "merge") ?? "replace")}
            options={[
              { value: "replace", label: "Replace current archive" },
              { value: "merge", label: "Merge with current archive" },
            ]}
            className="!w-52 !gap-0"
          />

          <GlassButton
            size="lg"
            material="clear"
            className="text-[#F0F4F8]"
            icon={<Upload />}
            onClick={() => fileInputRef.current?.click()}
          >
            Import JSON
          </GlassButton>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImportFile(file);
              e.target.value = "";
            }}
          />
        </div>

        {statusMessage && (
          <p className="rounded-xl bg-[#0B1222]/70 px-3 py-2 font-mono text-[11px] text-[#C6EBBE]">
            {statusMessage}
          </p>
        )}
      </GlassCard>

      {/* Demo Data */}
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#95B2B0]/25 p-5"
      >
        <div>
          <h2 className="text-sm font-medium text-[#F0F4F8]">Example archive</h2>
          <p className="mt-1 text-xs text-[#95B2B0]">
            Load 18 fictional journeys (flights, Indian &amp; European rail, road trips, ferries) to explore the atlas and Wrapped.
          </p>
        </div>
        <GlassButton
          size="md"
          material="clear"
          className="text-[#C6EBBE]"
          icon={<Sparkles />}
          onClick={() => {
            if (
              journeys.length === 0 ||
              window.confirm("Replace your current archive with the fictional example archive?")
            ) {
              void loadDemoArchive();
            }
          }}
        >
          Load example archive
        </GlassButton>
      </GlassCard>

      {/* Danger Zone */}
      <GlassCard
        live
        blur={8}
        tint={0.28}
        className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#E07A7A]/30 p-5"
      >
        <div>
          <h2 className="text-sm font-medium text-[#F2B3B3]">Delete all data</h2>
          <p className="mt-1 text-xs text-[#95B2B0]">
            Permanently remove every journey, place, visit status and preference from this browser.
          </p>
        </div>
        <GlassButton
          size="md"
          material="tinted"
          className="bg-[#A64B4B] text-white"
          icon={<Trash2 />}
          onClick={() => {
            if (
              window.confirm(
                "Delete ALL local MILEPOST data? This cannot be undone unless you exported a JSON backup."
              )
            ) {
              void clearAllData();
            }
          }}
        >
          Delete all data
        </GlassButton>
      </GlassCard>
    </div>
  );
}
