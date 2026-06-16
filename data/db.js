// data/db.js — único ponto de acesso ao db.json
import { readFileSync, writeFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dir = dirname(fileURLToPath(import.meta.url))
const DB_PATH = join(__dir, 'db.json')

export function readDB() {
  return JSON.parse(readFileSync(DB_PATH, 'utf-8'))
}

export function writeDB(data) {
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8')
}

// Helper: busca coleção e retorna [db, colecao]
export function getCollection(name) {
  const db = readDB()
  return [db, db[name]]
}
