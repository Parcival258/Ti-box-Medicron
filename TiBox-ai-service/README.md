# TiBox AI Service

Microservicio independiente para **TiBox Medicron** encargado de:

1. **Transcripción y extracción estructurada de notas de voz / texto** en modo dual:
   - **Gemini API** (`@google/genai`, modelo por defecto `gemini-3.5-flash-lite`) en una sola llamada multimodal.
   - **Local / On-Premise**: servidor **Whisper** compatible OpenAI (`/v1/audio/transcriptions`) + **Ollama** (`/api/chat` con salida JSON).
   - **Modo Auto**: intenta el proveedor principal y hace fallback automático al secundario.
2. **Bot de Telegram** (`polling` para intranet sin puertos públicos o `webhook` para servidores públicos).
3. **Generación de resumen ejecutivo** para informes trimestrales y anuales.

---

## Ejecución rápida en desarrollo

```bash
cd TiBox-ai-service
cp .env.example .env
npm install
npm run dev
```

En `TiBox-backend/.env`, configura:

```env
AI_SERVICE_URL=http://127.0.0.1:4100
AI_SERVICE_SECRET=change-this-shared-secret
```

*(El valor de `AI_SERVICE_SECRET` debe ser idéntico en `TiBox-backend` y `TiBox-ai-service`.)*

---

## Cómo usar modo Local (Whisper + Ollama)

1. **Ollama**:
   ```bash
   ollama pull qwen2.5:7b
   ```
   Asegúrate de que Ollama escuche en `http://127.0.0.1:11434` (o la URL de tu servidor).

2. **Whisper local (compatible OpenAI `/v1/audio/transcriptions`)**:
   Puedes levantar `faster-whisper-server` / `speaches` en Docker:
   ```bash
   docker run -d -p 8000:8000 fedirz/faster-whisper-server:latest-cpu
   ```
   *(O la imagen CUDA si dispones de GPU.)*

3. Desde **TiBox → Casos e Informes → IA y Telegram**, cambia el modo a **Local** o **Auto** y pulsa **Probar conexiones**.

---

## Cómo migrar este microservicio a otro servidor

Toda la lógica de IA y Telegram vive dentro de `TiBox-ai-service/`. Para moverlo a otra máquina:

1. Copia únicamente la carpeta `TiBox-ai-service/` (o construye su `Dockerfile`).
2. Configura `TIBOX_BACKEND_URL` apuntando a la IP/dominio de `TiBox-backend` y mantén el mismo `AI_SERVICE_SECRET`.
3. En `TiBox-backend/.env`, actualiza `AI_SERVICE_URL` a la nueva URL del microservicio.
