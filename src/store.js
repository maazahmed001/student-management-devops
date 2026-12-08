'use strict';

/**
 * In-memory store (used automatically when DATABASE_URL is not set, e.g., in unit tests & CI)
 */
class MemoryStudentStore {
  constructor() {
    this.students = [];
    this.nextId = 1;
  }

  async init() {
    // No external setup needed for in-memory storage
  }

  async getAll() {
    return [...this.students].sort((a, b) => a.id - b.id);
  }

  async getById(id) {
    return this.students.find((s) => s.id === Number(id)) || null;
  }

  async create({ rollNumber, name, email, department }) {
    const student = {
      id: this.nextId++,
      rollNumber: rollNumber.trim(),
      name: name.trim(),
      email: email.trim(),
      department: department.trim(),
      createdAt: new Date().toISOString()
    };
    this.students.push(student);
    return student;
  }

  async update(id, { rollNumber, name, email, department }) {
    const existing = await this.getById(id);
    if (!existing) {
      return null;
    }
    if (rollNumber !== undefined) existing.rollNumber = rollNumber.trim();
    if (name !== undefined) existing.name = name.trim();
    if (email !== undefined) existing.email = email.trim();
    if (department !== undefined) existing.department = department.trim();
    return existing;
  }

  async remove(id) {
    const idx = this.students.findIndex((s) => s.id === Number(id));
    if (idx === -1) {
      return null;
    }
    const [deleted] = this.students.splice(idx, 1);
    return deleted;
  }

  async close() {
    // Nothing to close
  }
}

/**
 * PostgreSQL store (used when DATABASE_URL is provided, e.g., in Docker Compose)
 */
class PostgresStudentStore {
  constructor(connectionString) {
    const { Pool } = require('pg');
    this.pool = new Pool({ connectionString });
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS students (
        id SERIAL PRIMARY KEY,
        roll_number VARCHAR(50) NOT NULL,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(150) NOT NULL,
        department VARCHAR(100) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  }

  _mapRow(row) {
    return {
      id: row.id,
      rollNumber: row.roll_number,
      name: row.name,
      email: row.email,
      department: row.department,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at
    };
  }

  async getAll() {
    const result = await this.pool.query(
      'SELECT id, roll_number, name, email, department, created_at FROM students ORDER BY id ASC'
    );
    return result.rows.map((r) => this._mapRow(r));
  }

  async getById(id) {
    const result = await this.pool.query(
      'SELECT id, roll_number, name, email, department, created_at FROM students WHERE id = $1',
      [Number(id)]
    );
    return result.rows[0] ? this._mapRow(result.rows[0]) : null;
  }

  async create({ rollNumber, name, email, department }) {
    const result = await this.pool.query(
      `INSERT INTO students (roll_number, name, email, department)
       VALUES ($1, $2, $3, $4)
       RETURNING id, roll_number, name, email, department, created_at`,
      [rollNumber.trim(), name.trim(), email.trim(), department.trim()]
    );
    return this._mapRow(result.rows[0]);
  }

  async update(id, { rollNumber, name, email, department }) {
    const existing = await this.getById(id);
    if (!existing) {
      return null;
    }
    const nextRoll = rollNumber !== undefined ? rollNumber.trim() : existing.rollNumber;
    const nextName = name !== undefined ? name.trim() : existing.name;
    const nextEmail = email !== undefined ? email.trim() : existing.email;
    const nextDept = department !== undefined ? department.trim() : existing.department;

    const result = await this.pool.query(
      `UPDATE students
       SET roll_number = $1, name = $2, email = $3, department = $4
       WHERE id = $5
       RETURNING id, roll_number, name, email, department, created_at`,
      [nextRoll, nextName, nextEmail, nextDept, Number(id)]
    );
    return result.rows[0] ? this._mapRow(result.rows[0]) : null;
  }

  async remove(id) {
    const result = await this.pool.query(
      `DELETE FROM students
       WHERE id = $1
       RETURNING id, roll_number, name, email, department, created_at`,
      [Number(id)]
    );
    return result.rows[0] ? this._mapRow(result.rows[0]) : null;
  }

  async close() {
    await this.pool.end();
  }
}

function createStore(databaseUrl) {
  if (databaseUrl) {
    return new PostgresStudentStore(databaseUrl);
  }
  return new MemoryStudentStore();
}

module.exports = {
  MemoryStudentStore,
  PostgresStudentStore,
  createStore
};
