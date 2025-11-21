// src/api/fiware.js

const FIWARE_SERVICE = "skill";
const FIWARE_SERVICE_PATH = "/";

const defaultHeaders = {
  "Fiware-Service": FIWARE_SERVICE,
  "Fiware-ServicePath": FIWARE_SERVICE_PATH,
};

// ----------------------
// 1) Estado atual (Orion)
// ----------------------
export async function getCurrentComfort() {
  const res = await fetch(
    `/orion/v2/entities/urn:ngsi-ld:skillComfort:001?options=keyValues`,
    {
      headers: {
        ...defaultHeaders,
      },
    }
  );

  if (!res.ok) {
    throw new Error(`Erro Orion: HTTP ${res.status}`);
  }

  return res.json(); // retorna o JSON direto
}

// ----------------------
// 2) Histórico (STH-Comet)
// ----------------------

// Função genérica para buscar histórico de um atributo
async function getSthAttributeHistory(attrName, lastN = 50) {
  const url = `/sth/STH/v1/contextEntities/type/SkillComfort/id/urn:ngsi-ld:skillComfort:001/attributes/${attrName}?lastN=${lastN}`;

  const res = await fetch(url, {
    headers: {
      ...defaultHeaders,
    },
  });

  if (!res.ok) {
    throw new Error(`Erro STH (${attrName}): HTTP ${res.status}`);
  }

  const json = await res.json();
  return json;
}

// Converte o formato do STH pra um array [ { time, value } ]
function parseSthValues(json, attrName) {
  try {
    const attr =
      json?.contextResponses?.[0]?.contextElement?.attributes?.find(
        (a) => a.name === attrName
      );

    // Alguns setups do STH usam "values", outros "points" (dependendo do modo)
    const values = attr?.values || attr?.points || [];

    return values.map((v) => ({
      time: v.recvTime || v.isoTime || v.timestamp || "",
      value:
        typeof v.attrValue !== "undefined"
          ? Number(v.attrValue)
          : typeof v.value !== "undefined"
          ? Number(v.value)
          : NaN,
    }));
  } catch (e) {
    console.error("Erro ao parsear STH:", e);
    return [];
  }
}

// Função para buscar histórico combinado (comfort, temperature, humidity)
export async function getComfortHistory(lastN = 50) {
  const [comfortJson, tempJson, humJson] = await Promise.all([
    getSthAttributeHistory("comfort", lastN),
    getSthAttributeHistory("temperature", lastN),
    getSthAttributeHistory("humidity", lastN),
  ]);

  const comfort = parseSthValues(comfortJson, "comfort");
  const temperature = parseSthValues(tempJson, "temperature");
  const humidity = parseSthValues(humJson, "humidity");

  // Juntar por índice (simplificação: assumimos mesma ordem temporal)
  const len = Math.min(comfort.length, temperature.length, humidity.length);
  const merged = [];

  for (let i = 0; i < len; i++) {
    merged.push({
      time: comfort[i].time || temperature[i].time || humidity[i].time,
      comfort: comfort[i].value,
      temperature: temperature[i].value,
      humidity: humidity[i].value,
    });
  }

  return merged;
}
