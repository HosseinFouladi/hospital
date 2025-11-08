import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import {Types} from "mongoose"

export async function GET(_: Request, { params }: { params: { id: string } }) {
  await connectToDB();
  // console.log("this is parammmmmms", params.id);
  const {id}= await params
  const user = await User.findById(id); // ✅ use params.id, not params
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json(user);
}


// PUT /api/users/:id
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  await connectToDB();
  const data = await req.json();
  const {id}= await params
  const updatedUser = await User.findByIdAndUpdate(id, data, { new: true });
  if (!updatedUser) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json(updatedUser);
}

// DELETE /api/users/:id
export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  await connectToDB();
  const {id}= await params
  const deletedUser = await User.findByIdAndDelete(id);
  if (!deletedUser) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json({ message: "User deleted successfully" });
}