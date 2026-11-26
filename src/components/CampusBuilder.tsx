import React, { useState } from 'react';
import { CampusConfig } from '../types/index.ts';
import { Building2, Sparkles, Upload, CheckCircle2, Sliders, Layers, AlertCircle, Plus, Trash2 } from 'lucide-react';

interface CampusBuilderProps {
  campus: CampusConfig;
  onUpdateCampus: (newConfig: CampusConfig) => void;
}

interface BlockDraft {
  name: string;
  floorsCount: number;
  roomsPerFloor: number;
  restroomsPerFloor: number;
  acPercentage: number;
}

export const CampusBuilder: React.FC<CampusBuilderProps> = ({ campus, onUpdateCampus }) => {
  const [activeMode, setActiveMode] = useState<'manual' | 'vlm'>('manual');
  const [institutionName, setInstitutionName] = useState(campus.institutionName);
  const [blocks, setBlocks] = useState<BlockDraft[]>(
    campus.blocks.map((b) => ({
      name: b.name,
      floorsCount: b.floorsCount,
      roomsPerFloor: b.roomsPerFloor,
      restroomsPerFloor: b.restroomsPerFloor || 2,
      acPercentage: b.acPercentage || 50,
    }))
  );

  // VLM State
  const [vlmImagePreview, setVlmImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [vlmAnalysisResult, setVlmAnalysisResult] = useState<any | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleAddBlock = () => {
    const nextChar = String.fromCharCode(65 + blocks.length);
    setBlocks([
      ...blocks,
      {
        name: `Block ${nextChar} (Residence Wing)`,
        floorsCount: 3,
        roomsPerFloor: 10,
        restroomsPerFloor: 2,
        acPercentage: 50,
      },
    ]);
  };

  const handleRemoveBlock = (index: number) => {
    if (blocks.length <= 1) return;
    setBlocks(blocks.filter((_, i) => i !== index));
  };

  const handleUpdateBlockField = (index: number, field: keyof BlockDraft, value: any) => {
    const updated = [...blocks];
    updated[index] = { ...updated[index], [field]: value };
    setBlocks(updated);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setVlmImagePreview(reader.result as string);
      setVlmAnalysisResult(null);
    };
    reader.readAsDataURL(file);
  };

  const handleRunVlmAnalysis = async () => {
    if (!vlmImagePreview) return;
    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/v1/campus/vlm-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: vlmImagePreview,
          mimeType: 'image/png',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to analyze floor plan');

      setVlmAnalysisResult(data.analysis);
      if (data.analysis.institutionName) {
        setInstitutionName(data.analysis.institutionName);
      }
      if (data.analysis.blocks && data.analysis.blocks.length > 0) {
        setBlocks(
          data.analysis.blocks.map((b: any) => ({
            name: b.name || 'VLM Detected Block',
            floorsCount: b.floorsCount || 3,
            roomsPerFloor: b.roomsPerFloor || 10,
            restroomsPerFloor: b.restroomsPerFloor || 2,
            acPercentage: b.acPercentage || 60,
          }))
        );
      }
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCommitArchitecture = async () => {
    setErrorMessage(null);
    try {
      const res = await fetch('/api/v1/campus/configure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          institutionName,
          blocks,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save campus configuration');

      onUpdateCampus(data.campus);
      setSaveSuccessMsg('Campus architectural parameters saved and 3D Digital Twin updated successfully!');
      setTimeout(() => setSaveSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  // Sample blueprint generator for one-click testing
  const handleLoadSampleBlueprint = () => {
    // Generate a simple SVG architectural blueprint data url
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
        <rect width="600" height="400" fill="#0f172a" />
        <rect x="50" y="50" width="500" height="300" fill="#1e293b" stroke="#38bdf8" stroke-width="4" />
        <rect x="50" y="170" width="500" height="60" fill="#0f172a" />
        <text x="250" y="205" fill="#94a3b8" font-family="sans-serif" font-size="14">CENTRAL CORRIDOR</text>
        <rect x="60" y="60" width="100" height="100" fill="#334155" stroke="#38bdf8" stroke-width="2" />
        <text x="80" y="115" fill="#38bdf8" font-family="sans-serif" font-size="12">ROOM 101 (AC)</text>
        <rect x="180" y="60" width="100" height="100" fill="#334155" stroke="#38bdf8" stroke-width="2" />
        <text x="200" y="115" fill="#38bdf8" font-family="sans-serif" font-size="12">ROOM 102</text>
        <rect x="300" y="60" width="100" height="100" fill="#334155" stroke="#38bdf8" stroke-width="2" />
        <text x="320" y="115" fill="#38bdf8" font-family="sans-serif" font-size="12">ROOM 103 (AC)</text>
        <rect x="420" y="60" width="120" height="100" fill="#4338ca" stroke="#818cf8" stroke-width="2" />
        <text x="440" y="115" fill="#ffffff" font-family="sans-serif" font-size="12">RESTROOM CORE</text>
      </svg>
    `;
    const encoded = `data:image/svg+xml;base64,${btoa(svg)}`;
    setVlmImagePreview(encoded);
  };

  const totalRooms = blocks.reduce((acc, b) => acc + b.floorsCount * b.roomsPerFloor, 0);
  const totalRestrooms = blocks.reduce((acc, b) => acc + b.floorsCount * b.restroomsPerFloor, 0);
  const estimatedACRooms = Math.round(
    blocks.reduce((acc, b) => acc + (b.floorsCount * b.roomsPerFloor * b.acPercentage) / 100, 0)
  );

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-emerald-400" />
              Dynamic Campus Architecture Builder
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Customize blocks, floors, room density, restrooms, and AC distributions manually or let Gemini VLM inspect building blueprints.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
            <button
              onClick={() => setActiveMode('manual')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 ${
                activeMode === 'manual'
                  ? 'bg-slate-800 text-emerald-400 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Manual Builder
            </button>
            <button
              onClick={() => setActiveMode('vlm')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 ${
                activeMode === 'vlm'
                  ? 'bg-slate-800 text-emerald-400 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              Gemini VLM Blueprint AI
            </button>
          </div>
        </div>

        {/* Aggregate Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-800 text-xs">
          <div>
            <span className="text-slate-500 block">Total Configured Blocks</span>
            <span className="text-lg font-bold text-white font-mono tabular-nums">{blocks.length} Blocks</span>
          </div>
          <div>
            <span className="text-slate-500 block">Total Rooms</span>
            <span className="text-lg font-bold text-white font-mono tabular-nums">{totalRooms} Rooms</span>
          </div>
          <div>
            <span className="text-slate-500 block">Restroom Facility Cores</span>
            <span className="text-lg font-bold text-indigo-400 font-mono tabular-nums">{totalRestrooms} Cores</span>
          </div>
          <div>
            <span className="text-slate-500 block">Rooms with Air Conditioning</span>
            <span className="text-lg font-bold text-cyan-400 font-mono tabular-nums">~{estimatedACRooms} AC Units</span>
          </div>
        </div>
      </div>

      {saveSuccessMsg && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* VLM Mode View */}
      {activeMode === 'vlm' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
          <div className="border-2 border-dashed border-slate-800 hover:border-slate-700 rounded-xl p-6 text-center space-y-3">
            <Upload className="w-8 h-8 text-slate-500 mx-auto" />
            <div className="text-sm font-medium text-white">Upload Building Blueprint / Floor Plan Image</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Upload a 2D architectural diagram, building CAD layout, or photo. Gemini 3.8 Flash Vision will extract blocks, corridors, room matrix, restrooms, and AC feasibility.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <label className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium cursor-pointer transition-colors">
                Choose Image File
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>
              <button
                type="button"
                onClick={handleLoadSampleBlueprint}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition-colors"
              >
                Load Sample Blueprint
              </button>
            </div>
          </div>

          {vlmImagePreview && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Uploaded Blueprint Preview</span>
                <div className="border border-slate-800 rounded-lg overflow-hidden bg-slate-950 p-2 flex items-center justify-center max-h-72">
                  <img src={vlmImagePreview} alt="Blueprint" className="max-h-64 object-contain rounded" />
                </div>
                <button
                  onClick={handleRunVlmAnalysis}
                  disabled={isAnalyzing}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  {isAnalyzing ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      Analyzing with Gemini 3.8 Flash Vision...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Run VLM Structure Analysis
                    </>
                  )}
                </button>
              </div>

              {vlmAnalysisResult && (
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-sm">VLM Detection Findings</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono text-[11px]">
                      Confidence: {Math.round(vlmAnalysisResult.overallConfidence * 100)}%
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Detected Architectural Features:</span>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      {vlmAnalysisResult.detectedFeatures?.map((f: string, idx: number) => (
                        <li key={idx}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 bg-slate-900 rounded border border-slate-800">
                    <span className="text-emerald-400 font-semibold block">Architectural Recommendation:</span>
                    <p className="text-slate-400 mt-0.5">{vlmAnalysisResult.recommendation}</p>
                  </div>

                  <p className="text-[11px] text-slate-500 italic">
                    The detected parameters have been pre-filled into the table below. You can make fine-tuning adjustments before saving.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Manual & Editable Blocks Configuration Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-white">Campus Blocks & Room Matrix Configuration</h3>
            <p className="text-xs text-slate-400">
              Review and customize each block name, floor heights, room count, and restrooms.
            </p>
          </div>

          <button
            onClick={handleAddBlock}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            Add Another Block
          </button>
        </div>

        {/* Institution Name */}
        <div className="space-y-1 max-w-md">
          <label className="text-xs font-medium text-slate-300">Institution / Residential Campus Name</label>
          <input
            type="text"
            value={institutionName}
            onChange={(e) => setInstitutionName(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:ring-1 focus:ring-emerald-500"
            placeholder="e.g. Apex University Residential Complex"
          />
        </div>

        {/* Blocks Table */}
        <div className="overflow-x-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Block / Hall Name</th>
                <th className="py-3 px-3">Floors</th>
                <th className="py-3 px-3">Rooms / Floor</th>
                <th className="py-3 px-3">Restrooms / Floor</th>
                <th className="py-3 px-3">AC Percentage</th>
                <th className="py-3 px-3">Total Beds</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {blocks.map((block, idx) => {
                const totalBlockRooms = block.floorsCount * block.roomsPerFloor;
                const approxBeds = Math.round(totalBlockRooms * 1.5);
                return (
                  <tr key={idx} className="hover:bg-slate-800/50">
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={block.name}
                        onChange={(e) => handleUpdateBlockField(idx, 'name', e.target.value)}
                        className="bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs text-white w-52 font-medium"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <input
                        type="number"
                        min="1"
                        max="8"
                        value={block.floorsCount}
                        onChange={(e) => handleUpdateBlockField(idx, 'floorsCount', parseInt(e.target.value, 10) || 1)}
                        className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-white w-16 font-mono text-center"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <input
                        type="number"
                        min="2"
                        max="30"
                        value={block.roomsPerFloor}
                        onChange={(e) => handleUpdateBlockField(idx, 'roomsPerFloor', parseInt(e.target.value, 10) || 1)}
                        className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-white w-16 font-mono text-center"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={block.restroomsPerFloor}
                        onChange={(e) => handleUpdateBlockField(idx, 'restroomsPerFloor', parseInt(e.target.value, 10) || 1)}
                        className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-indigo-300 w-16 font-mono text-center"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="10"
                          value={block.acPercentage}
                          onChange={(e) => handleUpdateBlockField(idx, 'acPercentage', parseInt(e.target.value, 10) || 0)}
                          className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-cyan-300 w-16 font-mono text-center"
                        />
                        <span className="text-slate-500">%</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-emerald-400 font-semibold">
                      {approxBeds} beds
                    </td>
                    <td className="py-3 px-3 text-right">
                      {blocks.length > 1 && (
                        <button
                          onClick={() => handleRemoveBlock(idx)}
                          className="p-1 text-slate-500 hover:text-rose-400 rounded transition-colors"
                          title="Delete block"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Commit Action Button */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button
            onClick={handleCommitArchitecture}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-lg shadow-emerald-900/30 transition-all flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Apply Architecture & Generate 3D Digital Twin
          </button>
        </div>
      </div>
    </div>
  );
};
