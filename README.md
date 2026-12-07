# BarberFlow — app iOS (React Native + Expo)

Versão iOS da app do cliente do **BarberFlow**, para a **RL Barber**. Faz o mesmo que a app Android (Kotlin)
e usa a **mesma API** do projeto web (`api/v1/index.php?r=…`), por isso o servidor não muda.

- App Android: [BarberFlow-Android](https://github.com/LeandroOliveira19/BarberFlow-Android)
- Web e API: [BarberFlow](https://github.com/LeandroOliveira19/BarberFlow)

## O que faz

- **Início:** dados e contactos da barbearia (Ligar, Email, Mapa), a próxima marcação e as reviews do Google.
- **Serviços** (lista vinda da API) e **Equipa** (grelha) com o **detalhe** de cada barbeiro.
- **Marcar:** serviço (numa folha ao estilo do iOS), barbeiro, uma semana de dias + **Outra data** (calendário do iPhone),
  horários livres em Manhã/Tarde → dados → código de 6 dígitos por email → sucesso.
- **Marcações:** lista guardada no telemóvel (funciona **sem internet**), puxar para atualizar, cancelar dentro do prazo,
  contactar a barbearia (Ligar, WhatsApp, Mapa) e **Terminar sessão**.
- **Português e inglês**, pela língua do iPhone (os erros do servidor também são traduzidos pelo código).
- **Definições** (roda dentada no Início): **lembrete** da marcação (1 h, 2 h ou 1 dia antes, notificação local que funciona
  sem internet), **Adicionar ao Calendário** do iPhone, os meus dados, vibração ao tocar, idioma e terminar sessão.
- Visual igual ao da app Android e do site (preto, dourado, letras Inter e Cinzel), com animações próprias do iOS:
  toque com mola e vibração, entradas em cascata, texto palavra a palavra e brilho dourado; respeitam "Reduzir movimento".

**"Login" do cliente:** como na app Android, não há senha. O cliente identifica-se ao fazer a 1.ª marcação e confirma
com o código enviado por email; a sessão fica guardada no telemóvel e o **Terminar sessão** apaga-a.

## Como correr

Requisitos: Node 20+ e a app **Expo Go** no iPhone (App Store). Não é preciso Mac.

```bash
npm install
npx expo start          # aparece um QR code: abre-o com a câmara do iPhone (Expo Go)
```

- O iPhone e o PC têm de estar na mesma rede (ou usar `npx expo start --tunnel`).
- A API está no servidor da UA: o iPhone tem de estar na rede da UA (eduroam) ou com a VPN da UA.
- Para testar no iPhone com a API do XAMPP do PC (por exemplo, com o PC ligado ao hotspot do iPhone):
  `php -S 0.0.0.0:8090 -t C:\xampp\htdocs` e
  `EXPO_PUBLIC_API_BASE=http://<IP do PC>:8090/projeto/projeto/api/v1/index.php npx expo start --lan`.
- No iPhone, o Expo Go só abre o projeto com a mesma conta Expo no PC (`npx expo login`).
- Para testar com a API do XAMPP no emulador Android:
  `EXPO_PUBLIC_API_BASE=http://10.0.2.2:8080/projeto/projeto/api/v1/index.php npx expo start --android`

## Instalar no iPhone sem PC (.ipa)

A cada push para `main`, o GitHub Actions (`.github/workflows/ipa.yml`) compila a app num Mac e gera o
**RLBarber.ipa sem assinatura** (separador **Actions** → última execução → **RLBarber-ipa**). Instala-se com o
**Sideloadly**, que assina com o Apple ID de quem instala (com um Apple ID gratuito a app dura 7 dias).
Esta versão usa a API da UA: o iPhone tem de estar no eduroam ou com a VPN da UA.

## Testes e verificação

```bash
npm test                # 30 testes (Jest): as regras da app Android e as novas (semana, data, lembrete, definições)
npx tsc --noEmit        # tipos
npx expo lint           # lint
```

## Encontrar cada parte no código

Cada ficheiro começa com um comentário com palavras-chave (as mesmas da app Android). No VS Code,
**Ctrl+Shift+F** e pesquisar a palavra:

| Palavra-chave | O que mostra |
|---|---|
| `#LOGIN`, `#MANTER_LOGIN`, `#LOGOUT` | identificação com o código, sessão guardada e terminar sessão |
| `#JSON`, `#LISTA`, `#DETALHE` | pedidos à API, listas (FlatList) e detalhe do barbeiro |
| `#NAVEGACAO`, `#MENU`, `#I18N` | separadores e pilhas (Expo Router), Definições e português/inglês |
| `#MARCAR`, `#CALENDARIO`, `#LEMBRETE`, `#DEFINICOES` | marcação, "Outra data", lembretes e preferências |
| `#TEMA`, `#LOGO`, `#ANIMACAO` | cores, letras, ícone e animações do iOS |
| `#REPOSITORIO`, `#REGRAS`, `#TESTES` | repositório, regras puras e testes Jest |

## Estrutura

```
src/app/            ecrãs (Expo Router): _layout (separadores nativos), index (Início), servicos,
                    equipa/ (lista e [id] = detalhe), marcar/ (index, servico, dados, verificar), marcacoes
src/api/            pedidos à API e tipos das respostas
src/dados/          repositório (único sítio que junta a API e os dados do telemóvel), AsyncStorage,
                    preferências, lembretes e Calendário
src/componentes/    Definições, ícone do serviço, foto ou iniciais
src/regras/         regras puras com testes (prazo para cancelar, carrossel, WhatsApp, validações…)
src/i18n/           textos em pt.ts e en.ts
src/tema/           cores, letras, componentes base e animações
assets/fonts/       Inter e Cinzel (SIL Open Font License 1.1)
```

---
Desenvolvido por **Leandro Oliveira** (Grupo 09, ESAN).
