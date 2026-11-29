import fs from 'fs';
const p='frontend/app/dashboard/page.tsx';
let s=fs.readFileSync(p,'utf8');
// TransactionDetails needs language
s=s.replace(
`function TransactionDetails({ id, onClose }: { id: string; onClose: () => void }) {
  const sectionId = 'transaction-details';
  const { state, load } = useDashboardPanel(\`/api/transactions/${'$'}{id}\`, normalizeTransaction);
  const detail = state.data;`,
`function TransactionDetails({ id, onClose }: { id: string; onClose: () => void }) {
  const sectionId = 'transaction-details';
  const { language } = useLanguage();
  const { state, load } = useDashboardPanel(\`/api/transactions/${'$'}{id}\`, normalizeTransaction);
  const detail = state.data;`
);
// CustomerLedgerPanel needs language
s=s.replace(
`function CustomerLedgerPanel({ id, onClose, onViewDetails }: { id: string; onClose: () => void; onViewDetails: (id: string, opener: HTMLButtonElement) => void }) {
  const sectionId = 'customer-ledger';
  const { state, load } = useDashboardPanel(\`/api/customers/${'$'}{id}\`, normalizeCustomerLedger, true);
  const ledger = state.data;`,
`function CustomerLedgerPanel({ id, onClose, onViewDetails }: { id: string; onClose: () => void; onViewDetails: (id: string, opener: HTMLButtonElement) => void }) {
  const sectionId = 'customer-ledger';
  const { language } = useLanguage();
  const { state, load } = useDashboardPanel(\`/api/customers/${'$'}{id}\`, normalizeCustomerLedger, true);
  const ledger = state.data;`
);
// pass language to TransactionRows in CustomerLedgerPanel if any missing (we used global replace earlier)
s=s.replace(/<TransactionRows /g,'<TransactionRows language={language} ');
// fix any double language prop
s=s.replace(/language=\{language\} language=\{language\}/g,'language={language}');
fs.writeFileSync(p,s);
console.log('ok');
