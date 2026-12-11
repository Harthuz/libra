# Libra

Registro pessoal de leituras para Android. Funciona offline e guarda os dados no próprio aparelho. Tem cronômetro e timer para as sessões de leitura, sequência (streak) da semana e postagens com texto, foto, vídeo e áudio em cada livro.

<p>
  <img src="docs/screenshots/inicio.png" width="220" alt="Tela inicial">
  <img src="docs/screenshots/timer.png" width="220" alt="Timer de leitura">
  <img src="docs/screenshots/detalhe.png" width="220" alt="Ficha com tempo de leitura">
</p>

## Funcionalidades

- **Tela inicial**: mostra o livro que você está lendo e há quantos dias, com o botão **Iniciar sessão de leitura**. Também tem:
  - **Leitura da semana**: minutos lidos em cada dia (de segunda a domingo), sequência atual e maior sequência, dias lidos na semana, tempo e sessões na semana, tempo total registrado
  - estatísticas gerais: lidos, lidos no ano, na fila, média de dias por livro, inconclusos
  - terminados recentemente, últimas postagens e o botão para ver todos os livros
- **Sessões de leitura**:
  - **cronômetro** (conta para cima) ou **timer** (contagem regressiva de 10 a 90 min ou outro tempo), com pausar, continuar, salvar e descartar
  - a tela fica acesa durante a sessão, e a sessão sobrevive se você fechar o app, com uma barra flutuante mostrando o tempo
  - no fim do timer, o celular vibra e toca um aviso
  - também dá para registrar sessões manualmente
  - a ficha de cada livro mostra o tempo total, a quantidade de sessões e a média por sessão
- **Acervo**: galeria ou lista, busca por título ou autor, filtros por status, ano, formato, estante e autor(a), e várias ordenações.
- **Ficha do livro**: atalhos “Comecei a ler” e “Terminei”, que preenchem as datas sozinhos.
- **Postagens**: em cada livro, com texto, fotos, vídeos e áudio, que pode ser anexado ou gravado na hora. As mídias ficam no IndexedDB do aparelho.
- **Capas**: busca automática no Google Books para os livros sem capa.
- **Backup**:
  - JSON com dados e postagens em texto
  - ZIP completo, com as mídias
  - CSV no padrão do Notion, com tempo de leitura e sessões, que também serve como material para IA
  - importação de qualquer um desses formatos, juntando ao acervo ou substituindo
- **Compatível com o **Muv****: os dois apps usam o mesmo formato de backup e o mesmo núcleo de código.
- Tema claro e escuro, que segue o sistema.

| Sessão | Lista | Filtros | Nova postagem | Escuro |
|---|---|---|---|---|
| <img src="docs/screenshots/sessao.png" width="160"> | <img src="docs/screenshots/lista.png" width="160"> | <img src="docs/screenshots/filtros.png" width="160"> | <img src="docs/screenshots/postagem.png" width="160"> | <img src="docs/screenshots/inicio-escuro.png" width="160"> |

## Instalação

1. Gere o APK (veja abaixo) ou use um APK já gerado.
2. Copie o arquivo para o celular, abra e permita **instalar apps desconhecidos**.
3. Funciona do Android 7 (API 24) em diante.

**Atualizar:** instale o APK novo por cima, sem desinstalar. Desinstalar apaga os dados. O APK precisa ser assinado com a mesma chave da versão instalada.

## Estrutura

```
libra/
├── src/
│   ├── core/            # núcleo compartilhado com o Muv
│   │   ├── core.css     # tema e componentes mobile
│   │   ├── core.js      # navegação, postagens, mídia (IndexedDB), ZIP, CSV
│   │   └── shell.js     # estrutura do app: abas, acervo, ficha, formulário, ajustes
│   └── libra.js         # regras do Libra: campos, tela inicial, CSV, capas
├── data/seed.json       # acervo inicial, usado só na primeira abertura
├── android/
│   ├── MainActivity.java  # WebView, ponte de arquivos, microfone, migração de dados
│   └── migrate.html       # copia os dados da versão 1.x (origem file://)
├── scripts/
│   ├── build.py         # gera dist/libra.html e, com --apk, dist/Libra.apk
│   ├── package_apk.py   # manifesto e recursos binários, ícones, zip alinhado
│   └── sign_v2.py       # assinatura APK v2
├── docs/screenshots/
├── dist/                # gerado (fora do Git)
└── keys/                # chave de assinatura (fora do Git)
```

## Como gerar

Requisitos: Python 3.10+ com `pillow` e `cryptography`, e o JDK 17+.

```bash
pip install pillow cryptography

# só a versão web (abre em qualquer navegador)
python scripts/build.py

# versão web + APK
export ANDROID_JAR=/caminho/para/android-34/android.jar
export D8=/caminho/para/build-tools/34.0.0/d8     # ou: export DX_JAR=/caminho/para/dx.jar
python scripts/build.py --apk
```

No Windows (PowerShell), troque `export X=...` por `$env:X = "..."`.

- O `android.jar` vem do Android SDK (pasta `platforms/android-34`). O `d8` fica em `build-tools`.
- A chave de assinatura fica em `keys/` (`libra-key.pem` e `libra-cert.pem`). Se a pasta estiver vazia, o script cria uma chave nova, mas um APK com chave nova **não instala por cima** da versão atual. Guarde a chave fora do repositório.

## Limitações

- O aviso do timer só toca com o app aberto. Se o celular bloquear a tela ou você trocar de app, o tempo continua sendo contado corretamente, e o aviso aparece quando você voltar.

## Dados e privacidade

- Tudo fica no aparelho: os registros no `localStorage` e as mídias no `IndexedDB`. Os dados só saem do aparelho quando você exporta.
- A internet só é usada para carregar capas e consultar o Google Books.
- `data/seed.json` contém o acervo inicial. Se o repositório for público, essa lista fica visível. Deixe o repositório privado ou esvazie o arquivo (`[]`).

### Formato do backup

```json
{
  "format": "acervo-pessoal",
  "version": 2,
  "app": "libra",
  "exportedAt": "2026-12-11T16:40:00.000Z",
  "books": [
    {
      "id": "…", "title": "…", "authors": ["…"], "year": "2026", "status": "Lendo",
      "start": "2026-09-26", "end": "", "types": ["Físico"], "shelves": ["Leituras"], "image": "https://…",
      "sessions": [{ "id": "…", "at": "2026-12-11T13:50", "min": 25, "mode": "timer" }],
      "posts": [{ "id": "…", "at": "2026-12-11T13:40", "text": "…", "media": [{ "id": "…", "type": "image", "mime": "image/jpeg" }] }]
    }
  ]
}
```

O backup completo (`.zip`) traz esse `backup.json` e as mídias em `media/<id>`. O Muv usa o mesmo formato, mas guarda a lista em `movies`.

## Versões

Veja o [CHANGELOG](CHANGELOG.md). Os APKs ficam em [Releases](../../releases).
