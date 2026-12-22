# OptionXI Web

[![Build](https://github.com/optionxi/optionxi-webapp-community/actions/workflows/build.yml/badge.svg)](https://github.com/optionxi/optionxi-webapp-community/actions/workflows/build.yml)
[![Gitleaks](https://github.com/optionxi/optionxi-webapp-community/actions/workflows/gitleaks.yml/badge.svg)](https://github.com/optionxi/optionxi-webapp-community/actions/workflows/gitleaks.yml)

Open-source web app for exploring and learning the Indian stock market, built with Next.js.

**Live app:** [app.optionxi.com](https://app.optionxi.com) · **Mobile app:** [optionxi-flutter-community](https://github.com/optionxi/optionxi-flutter-community)

![OptionXI on tablet, laptop and phone](screenshots/webapp-optionxi.png)

## Features

- **Stocks:** price charts, 52-week range, performance and financials
- **Screeners:** standard and Pro screeners, Bollinger breakouts, top gainers, losers and volume
- **Market view:** heatmap, sectors and market news
- **Derivatives:** option chain, OI changers, long and short buildup, strategy builder
- **AI tools:** stock and index breakouts, Nifty view, assistant
- **Alerts:** per-symbol alerts
- **Brokers:** Fyers, Upstox and Zerodha pages

## Screenshots

### Dashboard and stocks

| | |
|---|---|
| **Dashboard**<br>![Dashboard](screenshots/pages/dashboard.png) | **Stock overview**<br>![Stock overview](screenshots/pages/stock.png) |
| **Financials**<br>![Financials](screenshots/pages/financials.png) | **Breakout alerts**<br>![Breakout alerts](screenshots/pages/alerts.png) |

### Screeners and market

| | |
|---|---|
| **Screeners**<br>![Screeners](screenshots/pages/screeners.png) | **Screener Pro**<br>![Screener Pro](screenshots/pages/screeners-pro.png) |
| **Heat map**<br>![Heat map](screenshots/pages/heatmap.png) | **Sector performance**<br>![Sector performance](screenshots/pages/sectors.png) |
| **Top gainers**<br>![Top gainers](screenshots/pages/top-gainers.png) | **Market news**<br>![Market news](screenshots/pages/market-news.png) |

### Options and AI

| | |
|---|---|
| **Option chain**<br>![Option chain](screenshots/pages/option-chain.png) | **Strategy builder**<br>![Strategy builder](screenshots/pages/strategy-builder.png) |
| **AI stock picks**<br>![AI stock picks](screenshots/pages/ai-stock-breakouts.png) |

### Mobile

<img src="screenshots/pages/mobile-dashboard.png" alt="Mobile dashboard" width="300">

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/Radix UI, NextAuth (Google), Firebase, Supabase, Recharts.

## Getting started

Requires Node.js 24, plus your own Google OAuth, Firebase and Supabase credentials.

```bash
git clone https://github.com/optionxi/optionxi-webapp-community.git
cd optionxi-webapp-community
cp .env.example .env.local   # fill in your keys
npm install
npm run dev                  # http://localhost:3000
```

Enable the secret-scanning git hook before committing:

```bash
git config core.hooksPath .githooks
```

## Contributing

Bug reports, UI improvements and new screeners are welcome. Open an issue or a pull request.

## Disclaimer

For education only. Nothing here is investment advice.

## License

See [LICENSE](LICENSE).