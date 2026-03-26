"use client";

import { useEffect, useState } from "react";

export default function Home() {
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const res = await fetch("/api/stocks");
      const json = await res.json();
      setData(json);
    };

    fetchData();
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <h1>Live Market Data</h1>

      {data.length === 0 ? (
        <p>Loading...</p>
      ) : (
        data.map((item, index) => (
          <div key={index} style={{ marginBottom: 10 }}>
            <h3>{item.shortName}</h3>
            <p>Price: ₹{item.regularMarketPrice}</p>
            <p>Change: {item.regularMarketChangePercent}%</p>
          </div>
        ))
      )}
    </div>
  );
}
