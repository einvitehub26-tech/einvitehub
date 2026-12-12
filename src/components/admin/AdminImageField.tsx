import { useRef, useState } from 'react';
import { Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { adminApi } from '../../lib/api';
import type { MediaAsset } from '../../types';

interface AdminImageFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  mediaAssets?: MediaAsset[];
  onMediaUploaded?: (asset: MediaAsset) => void;
  helpText?: string;
}

export function AdminImageField({
  label,
  value,
  onChange,
  mediaAssets = [],
  onMediaUploaded,
  helpText,
}: AdminImageFieldProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [err, setErr] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr('');
    try {
      const asset = await adminApi.uploadMediaFile(file);
      onChange(asset.url);
      onMediaUploaded?.(asset);
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const imageAssets = mediaAssets.filter(
    (asset) => !asset.mime_type.startsWith('audio/') && !asset.name.toLowerCase().endsWith('.mp3')
  );

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-[#5C5852]">{label}</label>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="w-28 h-20 rounded-lg border border-[#E5E1DA] bg-[#F3F1ED] overflow-hidden shrink-0 flex items-center justify-center">
          {value ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-[#5C5852]" />
          )}
        </div>

        <div className="flex-1 w-full space-y-2">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Upload an image or paste image URL..."
            className="w-full px-3 py-2 text-sm bg-white border border-[#E5E1DA] rounded-lg focus:outline-none focus:border-[#8C6D32]"
          />

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#191816] text-white rounded-md hover:bg-[#2F2D29] disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : value ? 'Replace Image' : 'Upload Image'}</span>
            </button>

            {imageAssets.length > 0 && (
              <button
                type="button"
                onClick={() => setShowLibrary((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E1DA] bg-white text-[#191816] rounded-md hover:bg-[#F3F1ED]"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{showLibrary ? 'Hide Library' : 'Select from Library'}</span>
              </button>
            )}

            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          {helpText && <p className="text-[11px] text-[#5C5852]">{helpText}</p>}
          {err && <p className="text-xs text-red-700">{err}</p>}
        </div>
      </div>

      {showLibrary && imageAssets.length > 0 && (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 p-2.5 bg-[#FAF9F7] border border-[#E5E1DA] rounded-lg max-h-44 overflow-y-auto">
          {imageAssets.map((asset) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => {
                onChange(asset.url);
                setShowLibrary(false);
              }}
              className={`aspect-square rounded-md overflow-hidden border ${
                value === asset.url ? 'border-[#8C6D32] ring-2 ring-[#8C6D32]/30' : 'border-[#E5E1DA]'
              }`}
            >
              <img
                src={asset.url}
                alt={asset.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
