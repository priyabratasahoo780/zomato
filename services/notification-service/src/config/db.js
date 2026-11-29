const {Pool} = require("pg");

const pool = new Pool({
  user: process.env.DB_USER,
  host : process.env.DB_HOST,
  database: process.env.DB_PASSWORD,
  port: process.env.DB_PORT
});


const connectDb = async () => {
  try{
 await pool.query("select Now()")
 console.log("PostgreSQL connected");
 await createTables();
  } catch(error){
    console.error(
      "PostgreSQL connection failed:",
      error.message
    );
    process.exit(1);
  }
  
};

const createTables = async () => {
  await pool.query(
    `
    CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
      CREATE_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP);`
  );

  await pool.QUERY(`
    ID serial primary key,
    user_id INTEGER NOT NULL`)
}

