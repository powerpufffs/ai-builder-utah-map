set dotenv-load := true
set shell := ["bash", "-cu"]

default:
    @just --list

install:
    pnpm install

dev:
    pnpm run dev

build:
    pnpm run build

check:
    pnpm run check

ci:
    pnpm run ci

fix:
    pnpm run fix

audit:
    pnpm run audit:prod

db-generate:
    pnpm run db:generate

db-check:
    pnpm run db:check

db-migrate:
    pnpm run db:migrate

db-push:
    pnpm run db:push

db-studio:
    pnpm run db:studio

db-seed-map-csv:
    pnpm run db:seed:map-csv

hooks:
    pnpm run prepare
