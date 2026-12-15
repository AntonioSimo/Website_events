# Makefile — scorciatoie per il sito Next.js
# Uso: `make` (o `make help`) per l'elenco dei comandi.

PORT ?= 3000

.DEFAULT_GOAL := help
.PHONY: help install dev build start prod lint typecheck check clean reset

help: ## Mostra questo elenco
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-10s\033[0m %s\n", $$1, $$2}'

node_modules: package.json package-lock.json
	npm ci
	@touch node_modules

install: node_modules ## Installa le dipendenze (npm ci)

dev: node_modules ## Avvia il server di sviluppo (porta 3000, cambiabile con PORT=4000)
	npx next dev -p $(PORT)

build: node_modules ## Build di produzione
	npm run build

start: ## Avvia la build di produzione già compilata
	npx next start -p $(PORT)

prod: build start ## Build + avvio in modalità produzione

lint: node_modules ## ESLint
	npm run lint

typecheck: node_modules ## Controllo tipi TypeScript
	npx tsc --noEmit

check: lint typecheck build ## Quality gates (lint + tsc + build), come da DEVELOPMENT.md

clean: ## Rimuove la cartella .next
	rm -rf .next

reset: clean ## Rimuove .next e node_modules e reinstalla
	rm -rf node_modules
	$(MAKE) install
