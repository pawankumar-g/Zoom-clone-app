"use client";

import { useContext, useState } from "react";
import { AuthContext } from "@/contexts/AuthContext";
import { Lock, Eye, EyeOff } from "lucide-react";

export default function Authentication() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [formState, setFormState] = useState(0); // 0: login, 1: register
    const [showPassword, setShowPassword] = useState(false);
    const [open, setOpen] = useState(false);

    const { handleRegister, handleLogin } = useContext(AuthContext);

    const handleAuth = async () => {
        try {
            if (formState === 0) {
                await handleLogin(username, password);
            }
            if (formState === 1) {
                let result = await handleRegister(name, username, password);
                console.log(result);
                setUsername("");
                setMessage(result);
                setOpen(true);
                setError("");
                setFormState(0);
                setPassword("");
            }
        } catch (err: any) {
            console.log(err);
            let errorMessage = err.response?.data?.message || "An error occurred";
            setError(errorMessage);
        }
    };

    return (
        <div className="min-h-screen flex">
            {/* Left side - Background Image */}
            <div className="hidden sm:flex sm:w-1/2 bg-cover bg-center bg-no-repeat"
                 style={{ backgroundImage: "url(https://source.unsplash.com/random?wallpapers)" }}>
            </div>

            {/* Right side - Form */}
            <div className="w-full sm:w-1/2 flex items-center justify-center bg-white">
                <div className="w-full max-w-md px-8 py-8">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="flex justify-center mb-4">
                            <div className="bg-blue-600 p-3 rounded-full">
                                <Lock className="h-6 w-6 text-white" />
                            </div>
                        </div>
                        
                        {/* Toggle Buttons */}
                        <div className="flex mb-6">
                            <button
                                onClick={() => setFormState(0)}
                                className={`flex-1 py-2 px-4 rounded-l-lg border ${
                                    formState === 0 
                                        ? "bg-blue-600 text-white border-blue-600" 
                                        : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                                } transition-colors`}
                            >
                                Sign In
                            </button>
                            <button
                                onClick={() => setFormState(1)}
                                className={`flex-1 py-2 px-4 rounded-r-lg border ${
                                    formState === 1 
                                        ? "bg-blue-600 text-white border-blue-600" 
                                        : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                                } transition-colors`}
                            >
                                Sign Up
                            </button>
                        </div>
                    </div>

                    {/* Form */}
                    <form className="space-y-4">
                        {formState === 1 && (
                            <div>
                                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                                    Full Name
                                </label>
                                <input
                                    id="name"
                                    name="name"
                                    type="text"
                                    required
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    placeholder="Enter your full name"
                                />
                            </div>
                        )}

                        <div>
                            <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
                                Username
                            </label>
                            <input
                                id="username"
                                name="username"
                                type="text"
                                required
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                placeholder="Enter your username"
                            />
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    placeholder="Enter your password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-4 w-4 text-gray-400" />
                                    ) : (
                                        <Eye className="h-4 w-4 text-gray-400" />
                                    )}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="text-red-600 text-sm bg-red-50 p-3 rounded-md">
                                {error}
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={handleAuth}
                            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors mt-6"
                        >
                            {formState === 0 ? "Login" : "Register"}
                        </button>
                    </form>
                </div>
            </div>

            {/* Success Message */}
            {open && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg max-w-sm w-full mx-4">
                        <h3 className="text-lg font-medium text-gray-900 mb-2">Success!</h3>
                        <p className="text-gray-600 mb-4">{message}</p>
                        <button
                            onClick={() => setOpen(false)}
                            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
                        >
                            OK
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
