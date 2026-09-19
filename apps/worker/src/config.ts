export interface LanguageConfig {
    image: string;
    sourceFileName: string;
    compileCmd?: string[];
    runCmd: string[];
}

export const LANGUAGES: Record<string, LanguageConfig> = {
    'cpp': {
        image: 'codearena-cpp',
        sourceFileName: 'main.cpp',
        compileCmd: ['g++', '-O2', '-o', 'main', 'main.cpp'],
        runCmd: ['./main']
    },
    'python': {
        image: 'codearena-python',
        sourceFileName: 'main.py',
        runCmd: ['python', 'main.py']
    },
    'java': {
        image: 'codearena-java',
        sourceFileName: 'Main.java',
        compileCmd: ['javac', 'Main.java'],
        runCmd: ['java', 'Main']
    },
    'javascript': {
        image: 'codearena-javascript',
        sourceFileName: 'main.js',
        runCmd: ['node', 'main.js']
    }
};
