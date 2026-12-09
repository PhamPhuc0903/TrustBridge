import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { seedDatabase } from '../src/demo.seed';
async function run(){
  if(process.env.APP_MODE!=='cloud'||process.env.INIT_PILOT_DB!=='YES') throw new Error('Set APP_MODE=cloud and INIT_PILOT_DB=YES for a NEW dedicated pilot database only');
  const db=new PrismaClient();
  try{
    if(await db.user.count())throw new Error('Database already contains accounts. Refusing to seed cloud; use a fresh pilot DB.');
    await seedDatabase(db);
    console.log('Cloud pilot sample accounts seeded. No credentials printed.');
  }finally{await db.$disconnect();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
