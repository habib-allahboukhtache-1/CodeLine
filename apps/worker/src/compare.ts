export function compareOutput(actual: string, expected: string): boolean {
    const normalize = (str: string) => str
        .trim()
        .split(/\\r?\\n/)
        .map(line => line.trimEnd())
        .join('\\n');
    
    return normalize(actual) === normalize(expected);
}
