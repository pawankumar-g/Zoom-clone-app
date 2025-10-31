"use client";

import axios from "axios";
import httpStatus from "http-status";
import { createContext, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import server from "@/lib/environment";

export interface AuthContextType {
    userData: any;
    setUserData: (data: any) => void;
    addToUserHistory: (meetingCode: string) => Promise<any>;
    getHistoryOfUser: () => Promise<any>;
    handleRegister: (name: string, username: string, password: string) => Promise<string>;
    handleLogin: (username: string, password: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({} as AuthContextType);

const client = axios.create({
    baseURL: `${server}/api/v1/users`
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const authContext = useContext(AuthContext);
    const [userData, setUserData] = useState(authContext);
    const router = useRouter();

    const handleRegister = async (name: string, username: string, password: string) => {
        try {
            let request = await client.post("/register", {
                name: name,
                username: username,
                password: password
            });

            if (request.status === httpStatus.CREATED) {
                return request.data.message;
            }
        } catch (err) {
            throw err;
        }
    };

    const handleLogin = async (username: string, password: string) => {
        try {
            let request = await client.post("/login", {
                username: username,
                password: password
            });

            console.log(username, password);
            console.log(request.data);

            if (request.status === httpStatus.OK) {
                localStorage.setItem("token", request.data.token);
                router.push("/home");
            }
        } catch (err) {
            throw err;
        }
    };

    const getHistoryOfUser = async () => {
        try {
            let request = await client.get("/get_all_activity", {
                params: {
                    token: localStorage.getItem("token")
                }
            });
            return request.data;
        } catch (err) {
            throw err;
        }
    };

    const addToUserHistory = async (meetingCode: string) => {
        try {
            let request = await client.post("/add_to_activity", {
                token: localStorage.getItem("token"),
                meeting_code: meetingCode
            });
            return request;
        } catch (e) {
            throw e;
        }
    };

    const data = {
        userData,
        setUserData,
        addToUserHistory,
        getHistoryOfUser,
        handleRegister,
        handleLogin
    };

    return (
        <AuthContext.Provider value={data}>
            {children}
        </AuthContext.Provider>
    );
};
