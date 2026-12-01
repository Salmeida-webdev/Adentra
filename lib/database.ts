import { getDatabase } from "@netlify/database";

type QueryResult = { rows: Record<string, unknown>[]; rowCount: number | null };
type QueryClient = {
  query(sql: string, values?: unknown[]): Promise<QueryResult>;
};
type PooledClient = QueryClient & { release(): void };
type Pool = QueryClient & { connect(): Promise<PooledClient> };

function pool(): Pool {
  return getDatabase().pool as unknown as Pool;
}

function postgresSql(sql: string): string {
  let index = 0;
  const prepared = sql.replace(/\?/g, () => `$${++index}`);
  if (/^\s*INSERT OR IGNORE INTO\b/i.test(prepared)) {
    return `${prepared.replace(/INSERT OR IGNORE INTO/i, "INSERT INTO").replace(/;\s*$/, "")} ON CONFLICT DO NOTHING`;
  }
  return prepared;
}

function normalizeRow(row: Record<string, unknown>): Record<string, unknown> {
  if (typeof row.total === "string" && /^\d+$/.test(row.total)) {
    return { ...row, total: Number(row.total) };
  }
  return row;
}

class Statement {
  private values: unknown[] = [];

  constructor(private readonly sql: string) {}

  bind(...values: unknown[]): this {
    this.values = values;
    return this;
  }

  async execute(client: QueryClient = pool()): Promise<QueryResult> {
    return client.query(postgresSql(this.sql), this.values);
  }

  async first<T>(): Promise<T | null> {
    const result = await this.execute();
    return result.rows[0] ? (normalizeRow(result.rows[0]) as T) : null;
  }

  async all<T>(): Promise<{ results: T[] }> {
    const result = await this.execute();
    return { results: result.rows.map(normalizeRow) as T[] };
  }

  async run(): Promise<{ success: boolean }> {
    await this.execute();
    return { success: true };
  }
}

export type Database = ReturnType<typeof database>;

export function database() {
  return {
    prepare(sql: string) { return new Statement(sql); },
    async batch(statements: Statement[]) {
      const client = await pool().connect();
      try {
        await client.query("BEGIN");
        for (const statement of statements) await statement.execute(client);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
  };
}

export type PreparedStatement = Statement;
