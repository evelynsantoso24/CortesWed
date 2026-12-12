const acara = ['Sangjit', 'Prewedding', 'Pemberkatan & Hari H', 'Honeymoon', 'Makan Keluarga (opsional)'];

export default function Home() {
  return (
    <main>
      <h1>Rencana Nikah 2028</h1>
      <p>Tempat mencatat vendor dan menghitung budget.</p>
      <ul>
        {acara.map((nama) => (
          <li key={nama}>{nama}</li>
        ))}
      </ul>
    </main>
  );
}
