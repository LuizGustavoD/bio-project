# FisioSim 3D

Simulador 3D interativo do sistema nervoso autônomo (abas Choque, Frio, Corte, Luz, Calor e Comida).

## Estrutura
- `src/`: código-fonte (main.js, template.html, cenários de cada aba e o modelo anatômico).
- `build.mjs`: junta tudo em um único arquivo.
- `dist/index.html`: site pronto (já gerado), com tudo dentro.

## Gerar o site
    npm install
    npm run build

## Deploy no Render (Static Site)
- Build Command: `npm install && npm run build`
- Publish Directory: `dist`

Anatomia 3D: BodyParts3D © DBCLS, licença CC BY 4.0.
