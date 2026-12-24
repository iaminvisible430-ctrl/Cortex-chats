import React, { useState } from 'react';
import { Globe, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { WebsiteAnalysisResult } from '../types';

interface WebsiteAnalysisCardProps {
  analysis: WebsiteAnalysisResult;
}

export const WebsiteAnalysisCard: React.FC<WebsiteAnalysisCardProps> = ({ analysis }) => {
  const [expanded, setExpanded] = useState(false);

  if (!analysis) return null;

  return (
    <div className="liquid-glass my-3.5 rounded-xl overflow-hidden">
      <div className="px-4 py-3.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-[#94A3B8]">
            <Globe className="w-3.5 h-3.5 stroke-[1.6] text-[#0284C7] dark:text-[#38BDF8]" />
            <span>Website Analysis</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11.5px] truncate">{analysis.domain}</span>
          </div>
          <h4 className="font-medium text-[#0F172A] dark:text-[#F1F5FC] text-[15px] mt-1 truncate">
            {analysis.title}
          </h4>
          {analysis.description && (
            <p className="text-[13px] text-slate-600 dark:text-[#94A3B8] font-light line-clamp-2 mt-1 leading-relaxed">
              {analysis.description}
            </p>
          )}
        </div>

        <a
          href={analysis.url}
          target="_blank"
          rel="noreferrer noopener"
          className="shrink-0 p-1.5 text-slate-400 dark:text-[#94A3B8] hover:text-[#0284C7] dark:hover:text-[#38BDF8] rounded-lg transition-colors"
          title="Open website"
        >
          <ExternalLink className="w-4 h-4 stroke-[1.6]" />
        </a>
      </div>

      <div className="px-4 py-2.5 border-t border-black/[0.06] dark:border-white/[0.08] bg-white/50 dark:bg-white/[0.03] flex items-center justify-between flex-wrap gap-2 text-[12px] text-slate-600 dark:text-[#94A3B8]">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          {analysis.techStack && analysis.techStack.length > 0 && (
            <span className="truncate">{analysis.techStack.join(' · ')}</span>
          )}
          {analysis.wordCount ? (
            <span className="tabular-nums text-slate-500 dark:text-[#64748B]">
              {analysis.techStack && analysis.techStack.length > 0 ? '· ' : ''}
              ~{analysis.wordCount.toLocaleString()} words
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer shrink-0"
        >
          <span>{expanded ? 'Hide details' : 'View details'}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="px-4 py-3.5 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3 text-[13px] text-slate-700 dark:text-[#CBD5E1]">
          {analysis.aiSummary && (
            <div className="leading-relaxed whitespace-pre-line font-light">
              {analysis.aiSummary}
            </div>
          )}

          {analysis.headings && analysis.headings.length > 0 && (
            <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] space-y-1.5">
              <div className="text-[12px] font-medium text-slate-700 dark:text-[#E2E8F0]">
                Page structure
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {analysis.headings.slice(0, 6).map((h, hIdx) => (
                  <div
                    key={hIdx}
                    className="text-[12px] truncate flex items-center gap-2 text-slate-600 dark:text-[#94A3B8]"
                  >
                    <span className="font-mono text-[10.5px] text-slate-400 dark:text-[#64748B] shrink-0">
                      {h.level}
                    </span>
                    <span className="truncate">{h.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
