import jwt from "jsonwebtoken";
import Joi from "joi";
import User from "../models/user.js"; // ✅ ensure .js extension if using ES modules

// Validation schema for user input
const userSchema = Joi.object({
  name: Joi.string().min(3).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

export const userResolver = {
  Query: {
    // Fetch all users
    users: async (_, __, { user }) => {
      if (!user) throw new Error("Authentication required.");
      try {
        return await User.find();
      } catch (err) {
        throw new Error("Error fetching users: " + err.message);
      }
    },

    // Fetch single user by ID
    user: async (_, { id }, { user }) => {
      if (!user) throw new Error("Authentication required.");
      try {
        const foundUser = await User.findById(id);
        if (!foundUser) throw new Error("User not found");
        return foundUser;
      } catch (err) {
        throw new Error("Failed to fetch user: " + err.message);
      }
    },
  },

  Mutation: {
    // Create new user
    createUser: async (_, { input }) => {
      const { error } = userSchema.validate(input);
      if (error) throw new Error(error.details[0].message);

      try {
        const newUser = new User(input);
        return await newUser.save();
      } catch (err) {
        if (err.code === 11000) {
          throw new Error("Email address is already in use");
        }
        throw new Error("Failed to create user: " + err.message);
      }
    },

    // Update user profile
    updateUser: async (_, { id, input }, { user }) => {
      if (!user) throw new Error("Authentication required");
      if (user.userId !== id) {
        throw new Error("Unauthorized: you can only update your own profile");
      }

      try {
        const updatedUser = await User.findByIdAndUpdate(id, input, {
          new: true,
          runValidators: true, // ✅ ensure validation applies
        });
        if (!updatedUser) throw new Error("User not found for update");
        return updatedUser;
      } catch (err) {
        throw new Error("Failed to update user: " + err.message);
      }
    },

    // Delete user
    deleteUser: async (_, { id }, { user }) => {
      if (!user) throw new Error("Authentication required");
      if (user.userId !== id) {
        throw new Error("Unauthorized: you can only delete your own profile");
      }

      try {
        const deletedUser = await User.findByIdAndDelete(id);
        if (!deletedUser) throw new Error("User not found for deletion");
        return true;
      } catch (err) {
        throw new Error("Failed to delete user: " + err.message);
      }
    },

    // Login mutation
    login: async (_, { email, password }) => {
      const existingUser = await User.findOne({ email });
      if (!existingUser) throw new Error("Invalid credentials");

      const isMatch = await existingUser.comparePassword(password);
      if (!isMatch) throw new Error("Invalid credentials");

      const token = jwt.sign(
        { userId: existingUser.id, role: existingUser.role },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
      );

      return { token, user: existingUser };
    },
  },
};
