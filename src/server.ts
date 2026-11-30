import express, { type Application, type Request, type Response } from "express";
import { Pool } from "pg";

const app: Application = express();
const port = 3000;

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({extended:true}));

const pool = new Pool({
  "connectionString":"postgresql://neondb_owner:npg_eNobhnWlG6z2@ep-winter-mud-bik45tri.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=false&channel_binding=require"
});

const initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(255) NOT NULL DEFAULT 'attendee',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log("Database is Connected!!");
  } catch (error) {
    console.log("Connection Failed:",error);
  }
};
initDB();
app.get('/', (req:Request, res:Response) => {
  const {user_name,email,password} = req.body;

  res.status(200).json({
    success:true,
    message:"this is a test api",
    data:{user_name,email}
  });

})

app.post("/api/v1/auth/signup",async (req:Request, res:Response)=>{

  const {name, email, password, role} = req.body;

  try {
    const result = await pool.query(
      `
      INSERT INTO users (name, email, password, role)
      VALUES ($1,$2,$3,$4) RETURNING *
      `,
      [name, email, password, role]
    );

    res.status(201).json({
      "success": true,
      "message": "User registered successfully",
      "data": result.rows[0]
    });

  } catch (error:any) {

    res.status(500).json({
      success: false,
      message: error?.message,
      error:error      
    });
    
  }

});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})