import express, { type Application, type Request, type Response } from "express";
const app: Application = express();
const port = 3000;

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({extended:true}));

app.get('/', (req:Request, res:Response) => {
    const {user_name,email,password} = req.body;
  res.status(200).json({
    success:true,
    message:"this is a test api",
    data:{user_name,email}
  });
  console.log(req.body)
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})