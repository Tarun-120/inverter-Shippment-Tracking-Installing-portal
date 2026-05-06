export default function SafeScreen({ children, className = '' }) {
    return (
        <div className={`flex flex-col flex-1 h-full ${className}`}>
            {children}
        </div>
    );
}
