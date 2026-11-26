# Amigo Secreto 2026 🎄

Página para que las 41 personas del amigo secreto dejen su lista de deseos y avisen cuando no les llegó su regalito del día.

Las listas se guardan en una hoja de Google Sheets a través de un Apps Script.

## Archivos

- `index.html`: la página.
- `apps-script/Code.gs`: el código que conecta la página con Google Sheets.

## Puesta en marcha

### 1. Crear la hoja y el Apps Script

1. Crea una hoja de cálculo nueva en Google Drive (por ejemplo "Amigo Secreto 2026").
2. En la hoja, ve a **Extensiones > Apps Script**.
3. Borra todo lo que aparezca y pega el contenido completo de `apps-script/Code.gs`. Guarda.
4. Arriba a la derecha: **Implementar > Nueva implementación**.
5. En el engranaje elige **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
6. Da clic en **Implementar**, autoriza los permisos con tu cuenta y copia la **URL de la aplicación web** (termina en `/exec`).

### 2. Conectar la página

En `index.html`, busca esta línea y pega la URL entre las comillas:

```js
const API_URL = '';
```

### 3. Publicar en GitHub Pages

En el repo: **Settings > Pages > Build and deployment**, Source: **Deploy from a branch**, Branch: **main**, carpeta **/(root)**. Guarda y en un par de minutos la página queda en:

https://gisalgado87.github.io/AMIGO-SECRETO-DC-2026/

## Cómo funciona

- Cada persona escribe su lista y recibe un **código secreto** para editarla desde otro dispositivo. En el mismo navegador queda recordado.
- En su etiqueta, cada quien puede marcar los días en que no recibió regalito. Esos avisos aparecen en la sección **🔔 Recordatorios** para que su amigo secreto se ponga al día.
- La organizadora ve y puede corregir todo directamente en la hoja **Listas**. La columna `clave` es privada: nunca se muestra en la página.
- Si cambias `Code.gs` después, ve a **Implementar > Gestionar implementaciones**, edita la implementación y elige **Nueva versión** para que la URL siga siendo la misma.
