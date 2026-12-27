

import { useEffect, useRef, useState } from "react";

const WS_URL = import.meta.env.VITE_WS_URL;

export const useMatchSocket = (
    matchId,
    initialSeq,
    onMessage
) => {

    const [connectionStatus, setConnectionStatus] =
        useState("connecting");

    const lastSeqRef = useRef(initialSeq);
    const onMessageRef = useRef(onMessage);

    useEffect(() => {
        onMessageRef.current = onMessage;
    }, [onMessage]);

    useEffect(() => {

        if (!matchId) return;

        let socket;
        let reconnectTimer;
        let isActive = true;

        lastSeqRef.current = initialSeq;

        const connect = () => {

            if (!isActive) return;

            setConnectionStatus("connecting");

            socket = new WebSocket(
                `${WS_URL}?matchId=${encodeURIComponent(matchId)}&since=${lastSeqRef.current}`
            );

            socket.onopen = () => {

                if (!isActive) return;

                setConnectionStatus("connected");

                console.log("WebSocket connected");
            };

            socket.onmessage = (event) => {

                if (!isActive) return;

                try {

                    const data = JSON.parse(event.data);

                    if (data.type === "ball") {

                        if (data.seq <= lastSeqRef.current) {
                            return;
                        }

                        lastSeqRef.current = data.seq;
                    }

                    onMessageRef.current(data);

                } catch (error) {

                    console.error(
                        "WebSocket message error:",
                        error.message
                    );
                }
            };

            socket.onclose = () => {

                if (!isActive) return;

                setConnectionStatus("disconnected");

                console.log("WebSocket disconnected");

                reconnectTimer = setTimeout(() => {
                    connect();
                }, 2000);
            };

            socket.onerror = (error) => {

                console.error("WebSocket error:", error);
            };
        };

        connect();

        return () => {

            isActive = false;

            clearTimeout(reconnectTimer);

            if (socket) {
                socket.close();
            }
        };

    }, [matchId, initialSeq]);

    return connectionStatus;
};