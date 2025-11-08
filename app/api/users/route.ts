import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import { User } from "@/models/User";

export async function GET() {
  await connectToDB();
  const users = await User.find();
  return NextResponse.json(users);
}

export async function POST(req: Request) {
  await connectToDB();
  const data = await req.json();
  const newUser = await User.create(data);
  return NextResponse.json(newUser, { status: 201 });
}
