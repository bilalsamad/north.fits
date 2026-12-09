'use client';

export default function PrintReceipt() {
  return <button className="btn btn-solid" type="button" onClick={() => window.print()}>Print or save PDF</button>;
}
