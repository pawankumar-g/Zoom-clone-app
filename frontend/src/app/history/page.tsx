"use client";

import { useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthContext } from "@/contexts/AuthContext";
import { ArrowLeft, Calendar, Video, History as HistoryIcon } from "lucide-react";

interface Meeting {
    _id: string;
    user_id: string;
    meetingCode: string;
    date: string;
}

export default function History() {
    const router = useRouter();
    const { getHistoryOfUser } = useContext(AuthContext) as any;
    const [meetings, setMeetings] = useState<Meeting[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const data = await getHistoryOfUser();
                setMeetings(data);
            } catch (err) {
                console.error("Error fetching history:", err);
                setError("Failed to load meeting history");
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, [getHistoryOfUser]);

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const handleJoinMeeting = (meetingCode: string) => {
        router.push(`/${meetingCode}`);
    };

    const handleBack = () => {
        router.push("/home");
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading meeting history...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white shadow-sm">
                <div className="flex items-center justify-between px-5 py-4">
                    <div className="flex items-center space-x-4">
                        <button
                            onClick={handleBack}
                            className="flex items-center space-x-2 text-gray-600 hover:text-blue-600 transition-colors"
                        >
                            <ArrowLeft className="h-5 w-5" />
                            <span>Back to Home</span>
                        </button>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                        <HistoryIcon className="h-6 w-6 text-blue-600" />
                        <h1 className="text-2xl font-bold text-gray-800">Meeting History</h1>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="max-w-4xl mx-auto px-5 py-8">
                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                        {error}
                    </div>
                )}

                {meetings.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="bg-gray-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Video className="h-12 w-12 text-gray-400" />
                        </div>
                        <h3 className="text-xl font-semibold text-gray-800 mb-2">No meetings yet</h3>
                        <p className="text-gray-600 mb-6">You haven't joined any meetings yet. Start by joining a meeting!</p>
                        <button
                            onClick={handleBack}
                            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            Go to Home
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-semibold text-gray-800">
                                Your Recent Meetings ({meetings.length})
                            </h2>
                        </div>

                        {meetings.map((meeting) => (
                            <div
                                key={meeting._id}
                                className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center space-x-3 mb-2">
                                            <div className="bg-blue-100 p-2 rounded-lg">
                                                <Video className="h-5 w-5 text-blue-600" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-semibold text-gray-800">
                                                    Meeting: {meeting.meetingCode}
                                                </h3>
                                                <p className="text-sm text-gray-600">
                                                    User: {meeting.user_id}
                                                </p>
                                            </div>
                                        </div>
                                        
                                        <div className="flex items-center space-x-4 text-sm text-gray-500">
                                            <div className="flex items-center space-x-1">
                                                <Calendar className="h-4 w-4" />
                                                <span>{formatDate(meeting.date)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center space-x-3">
                                        <button
                                            onClick={() => handleJoinMeeting(meeting.meetingCode)}
                                            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                                        >
                                            Rejoin
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
