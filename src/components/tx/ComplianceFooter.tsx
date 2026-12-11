import { COMPLIANCE_NOTICE } from "@/lib/public-metrics";

export function ComplianceFooter() {
  return (
    <footer role="contentinfo" aria-label="責任博彩及免責聲明" className="border-t border-hairline bg-paper-2 px-4 pb-28 pt-4 text-[12px] leading-relaxed text-ink-2 lg:pb-5" data-testid="compliance-footer">
      <p>{COMPLIANCE_NOTICE}</p>
    </footer>
  );
}
