import { ArrowUpRight, FileText } from "lucide-react";

type ProductLink = { label: string; href: string };

function ExternalLinks({ title, links }: { title: string; links: ProductLink[] }) {
  return (
    <div className="product-link-group">
      <h3>{title}</h3>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}<ArrowUpRight size={14} aria-hidden="true" /></a>
          </li>
        ))}
      </ul>
    </div>
  );
}

const aiBridgeRelease = "https://github.com/jacxishipping/bridgeai3/releases/tag/v0.3.1";
const jxVgpuRelease = "https://github.com/jacxishipping/JXGPU/releases/tag/v0.2.0-rc.8";

export function ProductShowcase() {
  return (
    <section className="product-showcase" aria-label="Verified product records">
      <article className="product-card" id="ai-bridge" aria-labelledby="ai-bridge-title">
        <div className="product-card-heading">
          <div><p className="product-kicker">POLICY-GOVERNED COMPUTER CONTROL</p><h2 id="ai-bridge-title">AI Bridge</h2></div>
          <span className="product-version public">Public release <strong>v0.3.1</strong></span>
        </div>
        <p className="product-purpose">Connects authorized AI assistants and coding agents to computers their owners authorize, through a policy-enforced and audited control plane. Supported endpoints include Linux, Windows, and macOS.</p>
        <div className="product-facts">
          <div><h3>Who it is for</h3><p>Operators and teams connecting AI clients to owner-authorized computers with access policies, human review for sensitive actions, and an audit trail.</p></div>
          <div><h3>Important boundary</h3><p>AI Bridge is not an unrestricted remote root shell. Actions remain subject to server-side policy and approval controls.</p></div>
        </div>
        <div className="product-readiness" aria-label="AI Bridge readiness by deployment scope">
          <div><span>Local / lab</span><strong className="status-go">GO</strong></div>
          <div><span>Small controlled fleet</span><strong className="status-conditional">CONDITIONAL GO</strong><small>Hosted / physical RC evidence pending</small></div>
          <div><span>Public multi-tenant SaaS</span><strong className="status-no-go">NO-GO</strong></div>
        </div>
        <figure className="product-diagram">
          <img src="/diagrams/ai-bridge-architecture.png" alt="AI Bridge architecture: authorized AI clients pass through an OAuth and policy control plane; enrolled Linux, Windows, and macOS endpoints connect outbound, with decisions audited." />
          <figcaption>Architecture overview. See the linked project documentation for implementation details.</figcaption>
        </figure>
        <div className="product-links-grid">
          <ExternalLinks title="Release downloads" links={[
            { label: "Windows setup (.exe)", href: "https://github.com/jacxishipping/bridgeai3/releases/download/v0.3.1/AIBridgeSetup.exe" },
            { label: "Linux terminal client", href: "https://github.com/jacxishipping/bridgeai3/releases/download/v0.3.1/ai-bridge-linux-tui" },
            { label: "macOS terminal client", href: "https://github.com/jacxishipping/bridgeai3/releases/download/v0.3.1/ai-bridge-macos-tui" },
            { label: "SHA-256 checksums", href: "https://github.com/jacxishipping/bridgeai3/releases/download/v0.3.1/SHA256SUMS.txt" },
          ]} />
          <ExternalLinks title="Documentation" links={[
            { label: "Release notes and all files", href: aiBridgeRelease },
            { label: "Project README and architecture", href: "https://github.com/jacxishipping/bridgeai3#architecture" },
            { label: "Production readiness report", href: "https://github.com/jacxishipping/bridgeai3/blob/main/analysis/PRODUCTION_READINESS.md" },
            { label: "Security model", href: "https://github.com/jacxishipping/bridgeai3/blob/main/docs/security.md" },
            { label: "Support matrix", href: "https://github.com/jacxishipping/bridgeai3/blob/main/docs/support-matrix.md" },
            { label: "Architecture diagram source", href: "https://github.com/jacxishipping/jacxi_labs/blob/main/docs/diagrams/ai-bridge-architecture.mmd" },
          ]} />
        </div>
      </article>

      <article className="product-card" id="jx-vgpu" aria-labelledby="jx-vgpu-title">
        <div className="product-card-heading">
          <div><p className="product-kicker">NATIVE CPU VIRTUAL COMPUTE</p><h2 id="jx-vgpu-title">JX-VGPU</h2></div>
          <span className="product-version prerelease">Pre-release <strong>v0.2.0-rc.8</strong></span>
        </div>
        <p className="product-purpose">A software-defined virtual compute runtime backed by physical CPU cores and host system RAM, with SIMD dispatch, parallel execution, tensor operations, CPU AI inference, and distributed CPU compute capabilities.</p>
        <div className="product-facts">
          <div><h3>Who it is for</h3><p>Developers evaluating CPU-based compute and inference, or integrating through the documented Rust, C, C++, and Python interfaces.</p></div>
          <div><h3>Important boundary</h3><p>It does not use a physical GPU or treat system RAM as VRAM. External hardware validation gates remain open.</p></div>
        </div>
        <div className="vgpu-notice"><strong>Pre-release boundary</strong><span>CPU cores + system RAM; not a physical GPU. Review validation status before relying on this release.</span></div>
        <figure className="product-diagram">
          <img src="/diagrams/jx-vgpu-architecture.png" alt="JX-VGPU architecture: applications use SDKs and the CLI to reach a runtime that manages CPU cores, SIMD kernels, scheduling, and host system RAM; optional remote workers are CPU-based." />
          <figcaption>Runtime overview. Virtual device memory is host system RAM, not physical VRAM.</figcaption>
        </figure>
        <div className="product-links-grid">
          <ExternalLinks title="Release downloads" links={[
            { label: "Linux x86-64 package (.tar.gz)", href: "https://github.com/jacxishipping/JXGPU/releases/download/v0.2.0-rc.8/jxvgpu-0.2.0-rc.8-linux-x86_64.tar.gz" },
            { label: "Windows x86-64 package (.zip)", href: "https://github.com/jacxishipping/JXGPU/releases/download/v0.2.0-rc.8/jxvgpu-0.2.0-rc.8-windows-x86_64.zip" },
            { label: "SHA-256 checksums", href: "https://github.com/jacxishipping/JXGPU/releases/download/v0.2.0-rc.8/SHA256SUMS.txt" },
          ]} />
          <ExternalLinks title="Documentation" links={[
            { label: "Release notes and all files", href: jxVgpuRelease },
            { label: "Architecture", href: "https://github.com/jacxishipping/JXGPU/blob/main/ARCHITECTURE.md" },
            { label: "Installation", href: "https://github.com/jacxishipping/JXGPU/blob/main/INSTALLATION.md" },
            { label: "Compatibility and performance", href: "https://github.com/jacxishipping/JXGPU/blob/main/COMPATIBILITY.md" },
            { label: "Production readiness", href: "https://github.com/jacxishipping/JXGPU/blob/main/PRODUCTION_READINESS.md" },
            { label: "Architecture diagram source", href: "https://github.com/jacxishipping/jacxi_labs/blob/main/docs/diagrams/jx-vgpu-architecture.mmd" },
          ]} />
        </div>
      </article>
      <p className="product-source-note"><FileText size={13} aria-hidden="true" /> Release versions and package links point to the official jacxishipping GitHub repositories.</p>
    </section>
  );
}
