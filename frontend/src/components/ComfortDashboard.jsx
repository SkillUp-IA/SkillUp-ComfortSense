// src/components/ComfortDashboard.jsx
import { useEffect, useState } from "react";
import { getCurrentComfort, getComfortHistory } from "../api/fiware";
import ComfortHistoryChart from "./ComfortHistoryChart";

export default function ComfortDashboard() {
  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingCurrent, setLoadingCurrent] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [errorCurrent, setErrorCurrent] = useState("");
  const [errorHistory, setErrorHistory] = useState("");

  const loadCurrent = async () => {
    try {
      setLoadingCurrent(true);
      const data = await getCurrentComfort();
      setCurrent(data);
      setErrorCurrent("");
    } catch (err) {
      console.error(err);
      setErrorCurrent(err.message || String(err));
    } finally {
      setLoadingCurrent(false);
    }
  };

  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const data = await getComfortHistory(40); // últimos 40 pontos, por exemplo
      setHistory(data);
      setErrorHistory("");
    } catch (err) {
      console.error(err);
      setErrorHistory(err.message || String(err));
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    // primeira carga
    loadCurrent();
    loadHistory();

    // atualiza estado atual a cada 5s
    const currentId = setInterval(loadCurrent, 5000);
    // histórico a cada 20s (não precisa ser tão frequente)
    const historyId = setInterval(loadHistory, 20000);

    return () => {
      clearInterval(currentId);
      clearInterval(historyId);
    };
  }, []);

  const comfort = current?.comfort;
  const temperature = current?.temperature;
  const humidity = current?.humidity;
  const trackName = current?.trackName;
  const userId = current?.userId;

  const isComfortable = String(comfort) === "1";
  const comfortLabel = isComfortable ? "Confortável" : "Desconfortável";
  const comfortColor = isComfortable ? "bg-green-500" : "bg-red-500";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl space-y-4">
        {/* Card principal de estado atual */}
        <div className="bg-slate-900/80 rounded-2xl p-6 shadow-2xl border border-slate-800 flex flex-col md:flex-row gap-6">
          <div className="flex-1">
            <h1 className="text-2xl font-semibold mb-1">
              SkillUp ComfortSense
            </h1>
            <p className="text-sm text-slate-400 mb-4">
              Monitoramento em tempo real do conforto do aluno durante a trilha
              de aprendizado recomendada pela IA.
            </p>

            {loadingCurrent && !current ? (
              <p className="text-slate-400 text-sm">
                Carregando estado atual...
              </p>
            ) : errorCurrent && !current ? (
              <p className="text-red-400 text-sm">
                Erro ao carregar estado atual: {errorCurrent}
              </p>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-4">
                  <span
                    className={`w-3 h-3 rounded-full ${comfortColor} shadow-[0_0_15px_rgba(34,197,94,0.8)]`}
                  ></span>
                  <span className="text-lg font-medium">{comfortLabel}</span>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-slate-800/70 rounded-xl p-4">
                    <p className="text-xs text-slate-400">Temperatura</p>
                    <p className="text-2xl font-semibold">
                      {temperature != null
                        ? `${Number(temperature).toFixed(1)} °C`
                        : "--"}
                    </p>
                  </div>
                  <div className="bg-slate-800/70 rounded-xl p-4">
                    <p className="text-xs text-slate-400">Umidade</p>
                    <p className="text-2xl font-semibold">
                      {humidity != null
                        ? `${Number(humidity).toFixed(1)} %`
                        : "--"}
                    </p>
                  </div>
                </div>

                <div className="text-xs text-slate-400 space-y-1">
                  <p>
                    <span className="font-semibold">Trilha:</span>{" "}
                    {trackName || "não informado"}
                  </p>
                  <p>
                    <span className="font-semibold">UserId:</span>{" "}
                    {userId || "não informado"}
                  </p>
                </div>
              </>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => {
                  loadCurrent();
                }}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-sm font-medium transition-colors"
              >
                Atualizar estado
              </button>
              <button
                onClick={() => {
                  loadHistory();
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-medium transition-colors border border-slate-700"
              >
                Recarregar histórico
              </button>
            </div>

            {(errorCurrent || errorHistory) && (
              <p className="mt-2 text-xs text-red-400">
                {errorCurrent && <>Estado: {errorCurrent}. </>}
                {errorHistory && <>Histórico: {errorHistory}</>}
              </p>
            )}
          </div>

          {/* Dá pra pôr aqui um mini “insight” futuro da IA */}
          <div className="w-full md:w-64 bg-slate-950/60 border border-slate-800 rounded-2xl p-4 text-sm space-y-2">
            <p className="text-slate-300 font-semibold mb-1">
              Insight (mock IA)
            </p>
            <p className="text-slate-400">
              Com base nas últimas sessões, o aluno demonstra{" "}
              <span className="font-semibold text-sky-400">
                maior conforto
              </span>{" "}
              em temperaturas entre <span className="font-semibold">22–24 °C</span>{" "}
              e umidade em torno de{" "}
              <span className="font-semibold">45–55%</span>.
            </p>
            <p className="text-slate-500 text-xs">
              *Esse texto pode ser gerado pela SkillUp IA consumindo o
              histórico real do STH-Comet.
            </p>
          </div>
        </div>

        {/* Card do gráfico de histórico */}
        <div>
          {loadingHistory && history.length === 0 ? (
            <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800 text-slate-400 text-sm">
              Carregando histórico de conforto...
            </div>
          ) : (
            <ComfortHistoryChart data={history} />
          )}
        </div>
      </div>
    </div>
  );
}
