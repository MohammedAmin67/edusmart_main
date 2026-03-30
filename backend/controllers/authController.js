import { generateToken } from "../utils/generateToken.js";
import User from "../models/User.js";

const cookieBase = {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

const cookieOptions = (rememberMe = true) => {
  if (!rememberMe) return cookieBase;
  return {
    ...cookieBase,
    maxAge: 24 * 60 * 60 * 1000,
  };
};

export const signup = async (req, res) => {
  try {
    const { name, email, password, role, department, studentId, rememberMe } =
      req.body;

    const normalizedEmail = email?.toLowerCase();

    if (!normalizedEmail || !password || !name) {
      return res.status(400).json({ msg: "Missing required fields" });
    }

    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(400).json({ msg: "Email already exists" });
    }

    const userData = {
      name,
      email: normalizedEmail,
      password,
      role: role || "student",
    };

    if (userData.role === "faculty" && department)
      userData.department = department;
    if (userData.role === "student" && studentId)
      userData.studentId = studentId;

    const user = new User(userData);
    await user.save();

    const token = generateToken(user);
    res.cookie("token", token, cookieOptions(Boolean(rememberMe)));

    return res.status(201).json({
      msg: "User created successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        studentId: user.studentId,
        avatar: user.avatar,
      },
      token,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ msg: error.message || "Server error" });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password, role, rememberMe } = req.body;

    const normalizedEmail = email?.toLowerCase();
    if (!normalizedEmail || !password) {
      return res.status(400).json({ msg: "Email and password are required" });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user)
      return res.status(400).json({ msg: "Invalid email or password" });

    if (role && user.role !== role) {
      return res.status(400).json({ msg: "Invalid credentials for this role" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch)
      return res.status(400).json({ msg: "Invalid email or password" });

    const token = generateToken(user);
    res.cookie("token", token, cookieOptions(Boolean(rememberMe)));

    return res.status(200).json({
      msg: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        studentId: user.studentId,
        avatar: user.avatar,
      },
      token,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ msg: "Error logging in", error: error.message });
  }
};

export const logout = (req, res) => {
  // clear both variants (persistent and session)
  res.clearCookie("token", cookieOptions(true));
  res.clearCookie("token", cookieOptions(false));

  // extra hard-expire (some browsers)
  res.cookie("token", "", {
    ...cookieBase,
    expires: new Date(0),
    maxAge: 0,
  });

  return res.status(200).json({ msg: "Logout successful" });
};
