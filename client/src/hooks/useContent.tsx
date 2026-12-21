import axios from "axios"; // Importing axios for making HTTP requests
import { useEffect, useState } from "react"; // Importing useEffect and useState from React
import { BACKEND_URL } from "../config"; // Importing the backend URL from configuration

export interface Content {
  contentId: string
  folderId: string | null;
  content: string | undefined;
  title: string;
  link: string;
  type: string;
}


// Custom hook to manage and fetch content data
export function useContent(enabled = true) {
    // State to hold the fetched content
    const [contents, setContents] = useState<Content[]>([]);
    // True until the first request settles, so pages can show a loading state instead of "empty"
    const [loading, setLoading] = useState(true);

    // Function to refresh and fetch content from the backend
    function refresh() {
        axios.get(`${BACKEND_URL}/api/v1/content`, { // Making GET request to the backend API
            headers: {
                "Authorization": localStorage.getItem("token") // Including the token from localStorage for authentication
            }
        })
            .then((response) => {
                // If the request is successful, update the contents state with the fetched data
                setContents((response.data as { content: Content[] }).content);
                setLoading(false);
            })
            .catch((error) => {
                // Handle any error that occurs during the request (optional)
                console.error("Error fetching content:", error);
                setLoading(false);
            });
    }

    // useEffect hook to perform actions on component mount and set an interval for periodic refresh
    useEffect(() => {
        if (!enabled) return;

        refresh(); // Initial fetch when the component mounts

        // Set an interval to refresh content every 10 seconds
        const interval = setInterval(() => {
            refresh();
        }, 10 * 1000); // 10 seconds interval

        // Cleanup the interval on component unmount
        return () => {
            clearInterval(interval); // Clears the interval when the component is removed from the DOM
        };
    }, [enabled]); // Re-run when enabled transitions to true

    // Returning the contents and refresh function to be used in components that consume this hook
    return { contents, loading, refresh };
}