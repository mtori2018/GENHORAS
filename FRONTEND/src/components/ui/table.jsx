import * as React from "react";

export function Table({ className = "", ...props }) {
  return (
    <div className="relative w-full overflow-x-auto">
      <table {...props} className={"w-full caption-bottom text-sm " + className} />
    </div>
  );
}

export function TableHeader({ className = "", ...props }) {
  return <thead {...props} className={("[&_tr]:border-b " + className).trim()} />;
}

export function TableBody({ className = "", ...props }) {
  return <tbody {...props} className={("[&_tr:last-child]:border-0 " + className).trim()} />;
}

export function TableFooter({ className = "", ...props }) {
  return <tfoot {...props} className={("border-t bg-gray-50 font-medium " + className).trim()} />;
}

export function TableRow({ className = "", ...props }) {
  return (
    <tr
      {...props}
      className={("border-b transition-colors hover:bg-gray-50 data-[state=selected]:bg-gray-50 " + className).trim()}
    />
  );
}

export function TableHead({ className = "", ...props }) {
  return (
    <th
      {...props}
      className={(
        "h-10 whitespace-nowrap px-2 text-left align-middle font-medium text-gray-900 " + className
      ).trim()}
    />
  );
}

export function TableCell({ className = "", ...props }) {
  return <td {...props} className={("whitespace-nowrap p-2 align-middle " + className).trim()} />;
}

export function TableCaption({ className = "", ...props }) {
  return <caption {...props} className={("mt-4 text-sm text-gray-500 " + className).trim()} />;
}