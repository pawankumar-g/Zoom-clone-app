"use client";

import { useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthContext } from "@/contexts/AuthContext";
import { History, LogOut, Video } from "lucide-react";
import Image from "next/image";

export default function HomeComponent() {
    const router = useRouter();
    const [meetingCode, setMeetingCode] = useState("");
    const { addToUserHistory } = useContext(AuthContext);

    const handleJoinVideoCall = async () => {
        try {
            await addToUserHistory(meetingCode);
            router.push(`/${meetingCode}`);
        } catch (error) {
            console.error("Error adding to history:", error);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        router.push("/auth");
    };

    const handleHistory = () => {
        router.push("/history");
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Navigation Bar */}
            <div className="bg-white shadow-sm">
                <div className="flex items-center justify-between px-5 py-4">
                    <div className="flex items-center space-x-2">
                        <Video className="h-8 w-8 text-blue-600" />
                        <h2 className="text-2xl font-bold text-gray-800">Video Call</h2>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                        <button
                            onClick={handleHistory}
                            className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                            <History className="h-5 w-5" />
                            <span>History</span>
                        </button>
                        
                        <button
                            onClick={handleLogout}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                        >
                            Logout
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex items-center justify-center min-h-[calc(100vh-80px)] px-5">
                <div className="flex flex-col lg:flex-row items-center justify-center max-w-6xl w-full gap-12">
                    {/* Left Panel */}
                    <div className="flex-1 max-w-lg">
                        <div className="text-center lg:text-left">
                            <h2 className="text-4xl font-bold text-gray-800 mb-6 leading-tight">
                                Providing Quality Video Call Just Like Quality Education
                            </h2>
                            
                            <div className="flex flex-col sm:flex-row gap-4">
                                <input
                                    type="text"
                                    placeholder="Enter Meeting Code"
                                    value={meetingCode}
                                    onChange={(e) => setMeetingCode(e.target.value)}
                                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                                <button
                                    onClick={handleJoinVideoCall}
                                    disabled={!meetingCode.trim()}
                                    className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
                                >
                                    Join Meeting
                                </button>
                            </div>
                            
                            <p className="text-gray-600 mt-4">
                                Enter a meeting code to join an existing video call or create a new one.
                            </p>
                        </div>
                    </div>

                    {/* Right Panel */}
                    <div className="flex-1 flex justify-center">
                        <div className="relative">
                            <Image
                                src="/logo3.png"
                                alt="Video calling illustration"
                                width={400}
                                height={400}
                                className="rounded-2xl shadow-lg"
                            />
                            <div className="absolute -bottom-4 -right-4 bg-blue-600 text-white px-4 py-2 rounded-full text-sm font-medium">
                                Secure & Reliable
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Features Section */}
            <div className="bg-white py-16">
                <div className="max-w-6xl mx-auto px-5">
                    <h3 className="text-3xl font-bold text-center text-gray-800 mb-12">
                        Why Choose Our Video Calling Platform?
                    </h3>
                    
                    <div className="grid md:grid-cols-3 gap-8">
                        <div className="text-center p-6">
                            <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Video className="h-8 w-8 text-blue-600" />
                            </div>
                            <h4 className="text-xl font-semibold text-gray-800 mb-2">HD Video Quality</h4>
                            <p className="text-gray-600">Crystal clear video calls with adaptive quality based on your connection.</p>
                        </div>
                        
                        <div className="text-center p-6">
                            <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                <History className="h-8 w-8 text-green-600" />
                            </div>
                            <h4 className="text-xl font-semibold text-gray-800 mb-2">Meeting History</h4>
                            <p className="text-gray-600">Keep track of all your meetings and easily rejoin previous calls.</p>
                        </div>
                        
                        <div className="text-center p-6">
                            <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                <LogOut className="h-8 w-8 text-purple-600" />
                            </div>
                            <h4 className="text-xl font-semibold text-gray-800 mb-2">Secure & Private</h4>
                            <p className="text-gray-600">Your conversations are encrypted and secure with end-to-end privacy.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
