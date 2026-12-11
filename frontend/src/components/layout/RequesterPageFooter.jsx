import { Building2, ShieldCheck } from 'lucide-react';

export default function RequesterPageFooter() {
  return (
    <footer className="requester-page-footer">
      <div className="requester-page-footer__brand">
        <span className="requester-page-footer__icon" aria-hidden="true">
          <Building2 className="h-4 w-4" />
        </span>
        <span>
          <strong>BDU Smart Store</strong>
          <small>User workspace</small>
        </span>
      </div>

      <div className="requester-page-footer__status">
        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        <span>Secure workflow workspace</span>
        <span className="requester-page-footer__separator" aria-hidden="true" />
        <span>Bahir Dar University</span>
      </div>
    </footer>
  );
}
