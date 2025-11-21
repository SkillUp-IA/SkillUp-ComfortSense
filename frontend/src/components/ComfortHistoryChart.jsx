// src/components/ComfortHistoryChart.jsx
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

function formatTimeLabel(t) {
  if (!t) return "";
  // Se vier como "2025-11-21T12:34:56.000Z" ou similar
  const d = new Date(t);
  if (isNaN(d.getTime())) return t;
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export default function ComfortHistoryChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800 text-slate-400 text-sm">
        Ainda não há dados suficientes de histórico para exibir o gráfico.
      </div>
    );
  }

  return (
    <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800">
      <h2 className="text-lg font-semibold mb-2">
        Histórico de conforto x ambiente
      </h2>
      <p className="text-xs text-slate-400 mb-4">
        Dados baseados nos últimos eventos do dispositivo ComfortSense.
      </p>
      <div className="h-64" style={{ height: "16rem" }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="time"
              tickFormatter={formatTimeLabel}
              tick={{ fontSize: 10, fill: "#94a3b8" }}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 10, fill: "#94a3b8" }}
              label={{
                value: "Temp/Umidade",
                angle: -90,
                position: "insideLeft",
                style: { fill: "#94a3b8", fontSize: 10 },
              }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 10, fill: "#94a3b8" }}
              label={{
                value: "Conforto (0/1)",
                angle: 90,
                position: "insideRight",
                style: { fill: "#94a3b8", fontSize: 10 },
              }}
              domain={[0, 1]}
              allowDecimals={false}
            />
            <Tooltip
              labelFormatter={(l) => `Hora: ${formatTimeLabel(l)}`}
              formatter={(value, name) => {
                if (name === "comfort") {
                  return [
                    value === 1 ? "Confortável (1)" : "Desconfortável (0)",
                    "Conforto",
                  ];
                }
                if (name === "temperature") {
                  return [`${value.toFixed(1)} °C`, "Temperatura"];
                }
                if (name === "humidity") {
                  return [`${value.toFixed(1)} %`, "Umidade"];
                }
                return [value, name];
              }}
            />
            <Legend />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="temperature"
              strokeWidth={2}
              dot={false}
              name="Temperatura (°C)"
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="humidity"
              strokeWidth={2}
              dot={false}
              strokeDasharray="4 2"
              name="Umidade (%)"
            />
            <Line
              yAxisId="right"
              type="stepAfter"
              dataKey="comfort"
              strokeWidth={2}
              dot={false}
              name="Conforto (0/1)"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
