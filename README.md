<div align="center">

<img src="docs/icon.png" width="96" alt="Ícone do Libra">

# Libra

**Seu diário de leituras, no bolso.**

Acompanhe o que está lendo, cronometre suas sessões, mantenha a sequência da semana e guarde anotações em texto, foto, vídeo e áudio.

![Android 7+](https://img.shields.io/badge/Android-7%2B-3f4a3c?style=flat-square&logo=android&logoColor=white)
![Versão](https://img.shields.io/badge/vers%C3%A3o-2.3.0-3f4a3c?style=flat-square)
![Offline](https://img.shields.io/badge/funciona-offline-5f7a5c?style=flat-square)
![Capas](https://img.shields.io/badge/capas-Google%20Books-b48a3c?style=flat-square)

[**Baixar APK**](../../releases/latest) · [Novidades](CHANGELOG.md) · [Como gerar](#-como-gerar)

<br>

<img src="docs/screens/inicio.png" width="230" alt="Tela inicial com a semana de leitura">&nbsp;&nbsp;
<img src="docs/screens/timer.png" width="230" alt="Timer de leitura">&nbsp;&nbsp;
<img src="docs/screens/detalhe.png" width="230" alt="Ficha com tempo de leitura">

</div>

---

## ✦ Destaques

<table>
<tr>
<td width="50%" valign="top">

### 📖 Lendo agora
O livro atual aparece em destaque com **há quantos dias** você está nele e um atalho para começar uma sessão.

</td>
<td width="50%" valign="top">

### ⏱ Cronômetro e timer
Escolha **cronômetro** ou **timer** (de 10 a 90 min ou outro tempo). A tela fica acesa durante a sessão, uma barra flutuante mostra o tempo, e a sessão continua mesmo se você fechar o app.

</td>
</tr>
<tr>
<td valign="top">

### 🔥 Semana e calendário
Minutos lidos em cada dia da semana, **sequência atual** e **maior sequência**, e um **calendário** mês a mês. Dá para **marcar que leu** num dia sem usar o timer, com ou sem o tempo.

</td>
<td valign="top">

### 📝 Postagens
Cada livro tem uma linha do tempo com **texto, fotos, vídeos e áudio**, que pode ser gravado na hora. Serve para trechos, impressões e fotos de páginas.

</td>
</tr>
<tr>
<td valign="top">

### 🧭 Acervo
Galeria ou lista, busca por título, autor e postagens, filtros por status, ano, formato, estante e autor(a), e capas automáticas pelo Google Books.

</td>
<td valign="top">

### 💾 Seus dados, sempre com você
Tudo fica no aparelho. Você pode exportar em **JSON**, num **ZIP com as mídias** ou numa **planilha CSV** com o tempo e as sessões de leitura. O backup é compatível com o **Muv**.

</td>
</tr>
</table>

## 📱 Telas

<sub>Prints com dados de exemplo.</sub>

| Sessão | Lista | Filtros | Nova postagem | Escuro |
|:---:|:---:|:---:|:---:|:---:|
| <img src="docs/screens/sessao.png" width="150"> | <img src="docs/screens/lista.png" width="150"> | <img src="docs/screens/filtros.png" width="150"> | <img src="docs/screens/postagem.png" width="150"> | <img src="docs/screens/inicio-escuro.png" width="150"> |

## 🚀 Instalação

1. Baixe o `Libra-x.y.z.apk` em [**Releases**](../../releases/latest).
2. Abra o arquivo no celular e permita **instalar apps desconhecidos**.
3. Pronto. Para medir o tempo de leitura, toque em **Iniciar sessão de leitura** na tela inicial.

> [!WARNING]
> A versão 2.2.0 foi assinada com uma nova chave. Antes de desinstalar a versão anterior, use **Ajustes → Exportar backup completo**. Confira o ZIP e guarde uma cópia fora do app. Após instalar, use **Ajustes → Importar** e selecione o ZIP.

> [!NOTE]
> O aviso do timer só toca com o app aberto. Se a tela bloquear ou você trocar de app, o tempo continua sendo contado certo, e o aviso aparece quando você voltar.

## Sincronização pela VPN

Em **Ajustes → Sincronizar**, informe o IPv4 do computador na VPN e a porta `8788`. Toque em **Sincronizar agora**. O app mostra o horário do último envio e avisa quando houver alterações pendentes.

- O celular envia o conteúdo do backup JSON para o PostgreSQL. O servidor devolve somente o estado da gravação e os metadados necessários para detectar conflitos.
- Um acervo vazio bloqueia o envio tanto no app quanto no servidor. Se a instalação ainda não conhece a cópia remota, o app pede confirmação antes de substituí-la. Também há confirmação quando o acervo diminui.
- Cada gravação substitui a cópia anterior. Para restaurar dados e arquivos de mídia no aparelho, use o backup ZIP. A sincronização não baixa dados.

Veja o [guia do serviço e as consultas SQL](sync/README.md).

## 🔒 Privacidade

- Os registros ficam no `localStorage` e as mídias no `IndexedDB` do próprio aparelho. O app funciona offline e o envio para seu servidor é opcional.
- O app também usa a internet para buscar capas no Google Books e carregá-las.

## 🛠 Como gerar

<details>
<summary><b>Requisitos e comandos</b></summary>

<br>

**Requisitos:** Python 3.10+ (`pip install pillow cryptography`), JDK 17+ e, para o APK, o `android.jar` (API 34) e o `d8` do Android SDK.

```bash
# versão web (abre em qualquer navegador)
python scripts/build.py

# versão web + APK com os seus dados (data/seed.json), para uso próprio
export ANDROID_JAR=/caminho/android-34/android.jar
export D8=/caminho/build-tools/34.0.0/d8      # ou: export DX_JAR=/caminho/dx.jar
python scripts/build.py --apk

# APK sem dados pessoais, para publicar em Releases
python scripts/build.py --apk --release
```

No Windows (PowerShell), use `$env:ANDROID_JAR = "..."`. O resultado fica em `dist/`.

> [!IMPORTANT]
> A chave de assinatura fica em `keys/`, fora do Git. Um APK assinado com outra chave **não instala por cima** da versão atual. Guarde uma cópia dela em lugar seguro.

</details>

<details>
<summary><b>Estrutura do projeto</b></summary>

<br>

```
libra/
├── src/
│   ├── core/              núcleo compartilhado com o Muv
│   │   ├── core.css       tema e componentes mobile
│   │   ├── core.js        navegação, postagens, mídia, ZIP, CSV
│   │   └── shell.js       abas, acervo, ficha, formulário, ajustes
│   └── libra.js           campos, tela inicial, sessões, semana, capas
├── data/demo.json         dados de exemplo (prints) · seed.json pessoal fica fora do Git
├── android/               WebView nativo, ponte de rede e arquivos, migração
├── scripts/               build.py · package_apk.py · sign_v2.py
├── docs/screens/
├── dist/                  gerado (fora do Git)
└── keys/                  chave de assinatura (fora do Git)
```

</details>

<details>
<summary><b>Formato do backup</b></summary>

<br>

```json
{
  "format": "acervo-pessoal",
  "version": 2,
  "app": "libra",
  "books": [
    {
      "title": "…", "authors": ["…"], "status": "Lendo", "year": "2026",
      "start": "2026-09-26", "end": "", "types": ["Físico"], "shelves": ["Leituras"],
      "sessions": [{ "at": "2026-12-11T13:50", "min": 25, "mode": "timer" }],
      "posts": [{ "at": "2026-12-11T14:20", "text": "…", "media": [] }]
    }
  ]
}
```

O backup completo (`.zip`) traz esse `backup.json` e as mídias em `media/<id>`. O Muv usa o mesmo formato, mas guarda a lista em `movies`.

</details>

---

<div align="center"><sub>Feito para uso pessoal · irmão do <b>Muv</b>, o diário de filmes e séries</sub></div>
