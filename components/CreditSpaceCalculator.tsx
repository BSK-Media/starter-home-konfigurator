import React, { useEffect, useState } from 'react';
import { Landmark } from 'lucide-react';

// Dane partnera Credit Space (i tak są widoczne w adresie iframe na stronie).
const CREDITSPACE_LOGIN = 'starterhome';
const CREDITSPACE_PASSWORD = '9EZ3zEsQ';

interface Props {
  price: number;   // aktualna cena całkowita z konfiguratora (zł brutto)
  houseId: string; // unikalny identyfikator wtyczki
}

// Kalkulator Credit Space jako ostatnia pozycja konfiguratora – zawsze widoczny, bez rozwijania.
const CreditSpaceCalculator: React.FC<Props> = ({ price, houseId }) => {
  // Opóźnienie, żeby iframe nie przeładowywał się przy każdym kliknięciu opcji
  const [debouncedPrice, setDebouncedPrice] = useState(price);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedPrice(price), 600);
    return () => clearTimeout(t);
  }, [price]);

  if (debouncedPrice <= 0) return null;

  const params = new URLSearchParams({
    u: CREDITSPACE_LOGIN,
    p: CREDITSPACE_PASSWORD,
    c: String(Math.min(Math.round(debouncedPrice), 5000000)),
    co: 'build', // cel kredytu: budowa domu (wcześniej 'house' = zakup domu)
    t: '35', // start: 35 lat – jak "rata od" na pasku i na stronie
    l: '85', // start: kredyt 85% = wkład własny 15%
    id: houseId,
  });

  return (
    <div className="bg-white">
      <div className="flex items-start gap-4">
        <div className="p-3 bg-gray-50 text-[#729c36] border border-gray-100 shrink-0">
          <Landmark className="w-6 h-6" />
        </div>
        <div className="flex-1 pt-1">
          <h3 className="text-base sm:text-lg font-bold text-gray-900 uppercase tracking-wide">Rata kredytu</h3>
          <div className="mt-2 text-xs sm:text-sm text-gray-500 bg-gray-50 p-2 border-l-2 border-[#729c36] inline-block">
            Aktualne oferty banków dla Twojej konfiguracji. Przesuń suwaki, żeby zmienić wkład własny i okres kredytowania.
          </div>
        </div>
      </div>
      <div className="mt-6 -mx-2 sm:mx-0">
        <iframe
          title="Kalkulator kredytu Credit Space"
          src={`https://www.creditspace.pl/plugin/plugin.php?${params.toString()}`}
          style={{ border: 0, width: '100%', height: 420 }}
          loading="lazy"
        />
      </div>
    </div>
  );
};

export default CreditSpaceCalculator;
