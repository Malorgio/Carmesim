# Carmesim no Android

Wrapper WebView mínimo em volta do jogo web (`dist/`, gerado por
`scripts/prepare.mjs`). Sem código de jogo duplicado: o APK carrega os
mesmos arquivos do site, offline, com a arte das cartas baixada do KRCG
na primeira exibição (como no navegador).

## Build local

Precisa de JDK 17+ e Android build-tools 34 + plataforma 34:

```sh
ANDROID_HOME=$HOME/Android/Sdk bash scripts/build-android.sh
# gera ./Carmesim.apk
```

## Assinatura — leia antes de atualizar

O APK é assinado com uma chave de debug. **Atualizações precisam da mesma
chave do APK já instalado**; com outra chave o Android recusa a atualização
e desinstalar para reinstalar pode apagar o save local. A chave nunca vai
para o repositório: guarde o `debug.keystore` usado na primeira instalação
e aponte `KEYSTORE=/caminho/debug.keystore` nos builds seguintes.

O workflow `.github/workflows/android.yml` gera um APK de debug com chave
efêmera do CI — serve para testar, não para atualizar uma instalação
existente assinada com outra chave.
