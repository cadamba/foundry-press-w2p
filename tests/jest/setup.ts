import "@testing-library/jest-dom";

// Ensure Jest runs strictly against isolated local storage, never mutating real Supabase
process.env.FORCE_LOCAL_STORE = "true";
process.env.LOCAL_DATA_DIR = ".local-data-jest";
process.env.DISABLE_RATE_LIMIT = "true";
