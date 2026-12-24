import React, { useState } from 'react';
import { X, Folder, Plus, Check } from 'lucide-react';

interface ProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProject: string;
  onSelectProject: (name: string) => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  isOpen,
  onClose,
  currentProject,
  onSelectProject,
}) => {
  const [projects, setProjects] = useState([
    { id: '1', name: 'General Assistant', desc: 'Default personal workspace' },
    { id: '2', name: 'Product Engineering', desc: 'Frontend architecture & API specs' },
    { id: '3', name: 'Brand & Marketing', desc: 'Copywriting, landing pages & imagery' },
    { id: '4', name: 'Research & Papers', desc: 'Literature review & code summaries' },
  ]);
  const [newProjName, setNewProjName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    const newProj = {
      id: `p-${Date.now()}`,
      name: newProjName.trim(),
      desc: 'Custom project workspace',
    };
    setProjects([...projects, newProj]);
    onSelectProject(newProj.name);
    setNewProjName('');
    setIsCreating(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl border border-gray-200 p-5 text-gray-900">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-3">
          <div className="flex items-center gap-2">
            <Folder className="w-5 h-5 text-gray-700" />
            <h3 className="font-semibold text-gray-900 text-sm">Projects & Workspaces</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 p-1 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5 mb-4">
          {projects.map((p) => {
            const isSelected = currentProject === p.name;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onSelectProject(p.name);
                  onClose();
                }}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50/70 border-blue-200 text-blue-900'
                    : 'hover:bg-gray-50 border-transparent hover:border-gray-100 text-gray-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600">
                    <Folder className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold">{p.name}</div>
                    <div className="text-[11px] text-gray-400">{p.desc}</div>
                  </div>
                </div>
                {isSelected && <Check className="w-4 h-4 text-blue-600 stroke-[2.5]" />}
              </button>
            );
          })}
        </div>

        {isCreating ? (
          <form onSubmit={handleCreate} className="space-y-2 pt-2 border-t border-gray-100">
            <input
              type="text"
              value={newProjName}
              onChange={(e) => setNewProjName(e.target.value)}
              placeholder="Project name"
              autoFocus
              className="w-full px-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-blue-500"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-3 py-1.5 text-xs text-gray-500 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs bg-gray-900 text-white rounded-lg hover:bg-black"
              >
                Create
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="w-full py-2.5 px-3 border border-dashed border-gray-300 rounded-2xl text-xs font-medium text-gray-600 hover:text-gray-900 hover:border-gray-400 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create new project</span>
          </button>
        )}
      </div>
    </div>
  );
};
