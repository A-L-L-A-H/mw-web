export interface EvidenceLedgerEntry {
  readonly claimId: string;
  readonly sourceId: string;
  readonly status: string;
}

export function EvidenceLedger({ entries }: { readonly entries: readonly EvidenceLedgerEntry[] }) {
  return <table aria-label="Evidence ledger"><tbody>{entries.map((entry) => <tr key={entry.claimId}><td>{entry.claimId}</td><td>{entry.sourceId}</td><td>{entry.status}</td></tr>)}</tbody></table>;
}
