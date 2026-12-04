# BarberFlow — app iOS (React Native + Expo)

Versão iOS da app do cliente do **BarberFlow**, para a **RL Barber**. Faz o mesmo que a app Android (Kotlin)
e usa a **mesma API** do projeto web (`api/v1/index.php?r=…`), por isso o servidor não muda.

- App Android: [BarberFlow-Android](https://github.com/LeandroOliveira19/BarberFlow-Android)
- Web e API: [BarberFlow](https://github.com/LeandroOliveira19/BarberFlow)

## O que faz

- **Início:** dados e contactos da barbearia (Ligar, Email, Mapa), a próxima marcação e as reviews do Google.
- **Serviços** (lista vinda da API) e **Equipa** (grelha) com o **detalhe** de cada barbeiro.
- **Marcar:** serviço, barbeiro, carrossel de dias, horários livres em Manhã/Tarde → dados → código de 6 dígitos por email → sucesso.
- **Marcações:** lista guardada no telemóvel (funciona **sem internet**), puxar para atualizar, cancelar dentro do prazo,
  contactar a barbearia (Ligar, WhatsApp, Mapa) e **Terminar sessão**.
- **Português e inglês**, pela língua do iPhone (os erros do servidor também são traduzidos pelo código).
- Visual igual ao da app Android e do site: preto, dourado, letras Inter e Cinzel.

**"Login" do cliente:** como na app Android, não há senha. O cliente identifica-se ao fazer a 1.ª marcação e confirma
com o código enviado por email; a sessão fica guardada no telemóvel e o **Terminar sessão** apaga-a.

## Como correr

Requisitos: Node 20+ e a app **Expo Go** no iPhone (App Store). Não é preciso Mac.

```bash
npm install
npx expo start          # aparece um QR code: abre-o com a câmara do iPhone (Expo Go)
```

- O iPhone e o PC têm de estar na mesma rede (ou usar `npx expo start --tunnel`).
- A API está no servidor da UA: o iPhone precisa da **VPN da UA** ligada.
- Para testar com a API do XAMPP no emulador Android:
  `EXPO_PUBLIC_API_BASE=http://10.0.2.2:8080/projeto/projeto/api/v1/index.php npx expo start --android`

## Testes e verificação

```bash
npm test                # 20 testes (Jest): as mesmas regras e casos da app Android
npx tsc --noEmit        # tipos
npx expo lint           # lint
```

## Estrutura

```
src/app/            ecrãs (Expo Router): _layout (separadores nativos), index (Início), servicos,
                    equipa/ (lista e [id] = detalhe), marcar/ (index, dados, verificar), marcacoes
src/api/            pedidos à API e tipos das respostas
src/dados/          repositório (único sítio que junta a API e os dados do telemóvel) e AsyncStorage
src/regras/         regras puras com testes (prazo para cancelar, carrossel, WhatsApp, validações…)
src/i18n/           textos em pt.ts e en.ts
src/tema/           cores, letras e componentes base
assets/fonts/       Inter e Cinzel (SIL Open Font License 1.1)
```

---
Desenvolvido por **Leandro Oliveira** (Grupo 09, ESAN).
