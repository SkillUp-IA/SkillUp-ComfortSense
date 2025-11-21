# 🌡️📚 SkillUp ComfortSense

> IA + IoT descobrindo o melhor contexto de aprendizado para cada pessoa

---
## Vídeo Demonstrativo do projeto

- [Vídeo](https://www.youtube.com/watch?v=CSsI0evUToA)

## 1. O que é o projeto?

O **SkillUp ComfortSense** é um dispositivo IoT integrado ao **FIWARE** que mede:

- **Temperatura** e **umidade** do ambiente de estudo;
- **Conforto subjetivo** do aluno (se ele se sente bem ou mal para estudar);

Enquanto o aluno realiza uma trilha recomendada pela **SkillUp IA**, ele interage com o dispositivo:

- Um **botão** indica se está **confortável (1)** ou **desconfortável (0)**;
- Um **LED** mostra o estado atual de conforto;
- Um **sensor DHT22** mede temperatura e umidade em tempo real.

Esses dados são enviados via **MQTT** para a stack **FIWARE**, que registra:

- o **estado atual** no Orion Context Broker;
- o **histórico temporal** no STH-Comet / MongoDB.

No frontend (React), é exibido:

- o estado atual de conforto do aluno;
- temperatura e umidade atuais;
- informações da trilha;
- um **gráfico histórico** de conforto x ambiente.

A partir disso, a SkillUp IA pode aprender **em quais condições o aluno rende mais**: qual faixa de temperatura, umidade e horário de estudo geram melhores sessões.

---

## 2. Objetivo

- Mostrar, na prática, como **upskilling / reskilling baseado em IA** pode se beneficiar de dados do **mundo físico**.
- Integrar **ESP32 + MQTT + FIWARE + Frontend** em uma solução completa.
- Criar base para uma IA capaz de responder perguntas como:
  - “Em que horário você aprende melhor?”
  - “Qual temperatura te deixa mais produtivo?”
  - “Quais trilhas geram mais desconforto e precisam ser ajustadas?”

---

## 3. Arquitetura resumida

1. **ESP32 (ComfortSense)**
   - Lê o DHT22 → `temperature`, `humidity`;
   - Lê o botão → `comfort` (0 ou 1);
   - Atualiza o LED conforme o conforto;
   - Envia os dados via MQTT (formato **Ultralight 2.0**) no tópico:
     - `/TEF/comfort001/attrs`
   - Payload exemplo:
     - `comfort|1|temperature|24.5|humidity|50.0`

2. **MQTT Broker**
   - Recebe as mensagens do ESP32.
   - Entrega ao **IoT Agent Ultralight**.

3. **IoT Agent (Ultralight + MQTT)**
   - Está configurado com:
     - `apikey = TEF`
     - `resource = /TEF`
     - `entity_type = SkillComfort`
   - Converte o payload Ultralight em NGSI.
   - Atualiza a entidade no **Orion**:
     - `id = urn:ngsi-ld:skillComfort:001`
     - `type = SkillComfort`

4. **Orion Context Broker**
   - Guarda o **estado atual** do dispositivo (último valor de conforto, temperatura, umidade, etc.).

5. **STH-Comet + MongoDB**
   - Recebe notificações do Orion (via subscription).
   - Armazena o **histórico temporal** dos atributos:
     - `comfort`, `temperature`, `humidity`.

6. **Frontend (React + Tailwind + Recharts)**
   - Chama o Orion para o estado atual.
   - Chama o STH-Comet para pegar o histórico.
   - Mostra:
     - card com conforto atual, temperatura, umidade;
     - trilha e userId;
     - gráfico com conforto x temperatura x umidade ao longo do tempo.

---

## 4. Hardware

- 1x **ESP32**
- 1x **DHT22**
- 1x **Botão**
- 1x **LED** (pode ser o LED onboard – GPIO 2)
- Jumpers e resistores conforme necessidade

---

## 5. Fluxo de uso

1. Subir a stack FIWARE (MQTT, IoT Agent, Orion, STH-Comet, MongoDB).
2. Provisionar serviço e device no IoT Agent:
   - `apikey = TEF`
   - `resource = /TEF`
   - `device_id = comfort001`
3. Criar subscription do Orion → STH-Comet para `SkillComfort`.
4. Gravar o firmware abaixo no ESP32.
5. Ligar o dispositivo, apertar o botão algumas vezes e observar:
   - entidade atualizando no Orion;
   - histórico aparecendo no STH;
   - dashboard mostrando valores e gráfico.

---

## Integrantes 

- Lorenzo Andolfatto Coque | RM:563385
- Diogo Pelinson Duarte de Moraes | RM:563321
- Pedro Henrique Caires da Silva | RM: 562344
