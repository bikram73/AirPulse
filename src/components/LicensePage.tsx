import { useState } from 'react';
import { Scale, Check, Copy, Info, AlertTriangle } from 'lucide-react';

const MIT_LICENSE_TEXT = `MIT License

Copyright (c) 2026 AirPulse Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

const PERMISSIONS = [
  'Commercial use',
  'Modification',
  'Distribution',
  'Private use',
];

const CONDITIONS = ['Include copyright notice', 'Include license text'];

const LIMITATIONS = ['No liability', 'No warranty'];

export function LicensePage() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(MIT_LICENSE_TEXT);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-primary text-xs font-semibold uppercase tracking-wider">
            <Scale className="w-4 h-4" />
            <span>Open-Source License</span>
          </div>
          <h1 className="font-headline text-2xl lg:text-3xl font-bold text-text-primary">
            MIT License
          </h1>
          <p className="text-sm text-text-secondary max-w-2xl">
            AirPulse is released under the permissive MIT License. You are free to use, modify, and
            distribute the software subject to including the original copyright and license notice.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-surface-card border border-border-subtle hover:border-primary text-xs font-semibold text-text-primary transition-colors cursor-pointer shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-primary" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 text-primary" />
              <span>Copy License</span>
            </>
          )}
        </button>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface-card border border-border-subtle rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Check className="w-4 h-4 shrink-0" />
            <span>Permissions</span>
          </div>
          <ul className="flex flex-col gap-1.5 text-sm text-text-secondary">
            {PERMISSIONS.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-surface-card border border-border-subtle rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-secondary">
            <Info className="w-4 h-4 shrink-0" />
            <span>Conditions</span>
          </div>
          <ul className="flex flex-col gap-1.5 text-sm text-text-secondary">
            {CONDITIONS.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-surface-card border border-border-subtle rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-warning">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Limitations</span>
          </div>
          <ul className="flex flex-col gap-1.5 text-sm text-text-secondary">
            {LIMITATIONS.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-warning shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-surface-card border border-border-subtle rounded-xl p-5 lg:p-6">
        <h2 className="font-headline text-base font-semibold text-text-primary mb-3">
          Full License Text
        </h2>
        <pre className="font-mono text-xs lg:text-[13px] leading-relaxed text-text-secondary whitespace-pre-wrap bg-surface-secondary border border-border-subtle rounded-lg p-4 lg:p-5 overflow-x-auto">
          {MIT_LICENSE_TEXT}
        </pre>
      </section>

      <section className="bg-surface-card border border-border-subtle rounded-xl p-5 flex flex-col gap-2 text-sm text-text-secondary">
        <h2 className="font-headline text-base font-semibold text-text-primary">
          Third-Party Data & Attribution
        </h2>
        <p>
          The MIT License applies to the AirPulse source code. Live environmental data, reference
          methodologies, and optional integrations remain subject to their respective providers&apos;
          terms and attribution requirements: Open-Meteo, Copernicus Atmosphere Monitoring Service
          (CAMS), India CPCB, US EPA, Berkeley Earth, and optional WAQI services.
        </p>
      </section>
    </div>
  );
}
