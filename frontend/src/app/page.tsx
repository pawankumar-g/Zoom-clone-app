"use client";

import { useRouter } from "next/navigation";

export default function LandingPage() {
    const router = useRouter();

    const joinClass = () => {
        // Navigate to home page where users can join meetings
        router.push("/home");
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-800 flex items-center justify-center">
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md mx-4 text-center">
                <div className="mb-8">
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">Online Class</h1>
                    <p className="text-gray-600">Join your video class session</p>
                </div>

                <div className="space-y-6">
                    <button
                        onClick={joinClass}
                        className="w-full bg-blue-600 text-white py-6 px-8 rounded-lg hover:bg-blue-700 transition-colors font-medium text-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                    >
                        Join Class
                    </button>
                    
                    <p className="text-sm text-gray-500">
                        Click to join the class session
                    </p>
                </div>

                <div className="mt-8 text-center">
                    <p className="text-sm text-gray-500">
                        No registration required • Works in your browser
                    </p>
                </div>
            </div>
        </div>
    );
}
