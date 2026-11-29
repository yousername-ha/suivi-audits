// Notices des modules effectivement liés au binaire Go ; aucune dépendance autre que la bibliothèque standard.
package main

import (
	"debug/buildinfo"
	"encoding/json"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

type moduleNotice struct {
	Path              string   `json:"path"`
	Version           string   `json:"version"`
	Sum               string   `json:"sum"`
	SourceArchive     string   `json:"sourceArchive"`
	Notices           []string `json:"notices"`
	LicenseCandidates []string `json:"licenseCandidates"`
}

func escaped(value string) string {
	var result strings.Builder
	for _, c := range value {
		if c >= 'A' && c <= 'Z' {
			result.WriteByte('!')
			result.WriteRune(c + ('a' - 'A'))
		} else {
			result.WriteRune(c)
		}
	}
	return result.String()
}

func candidate(data []byte) string {
	s := strings.Join(strings.Fields(strings.ToLower(string(data))), " ")
	switch {
	case (strings.Contains(s, "apache license") && strings.Contains(s, "version 2.0")) || (strings.Contains(s, "apache-2.0") && strings.Contains(s, "apache.org/licenses/license-2.0")):
		return "Apache-2.0"
	case strings.Contains(s, "mozilla public license") && strings.Contains(s, "2.0"):
		return "MPL-2.0"
	case strings.Contains(s, "permission is hereby granted, free of charge"):
		return "MIT"
	case strings.Contains(s, "all advertising materials") && strings.Contains(s, "redistribution"):
		return "BSD-4-Clause-review-required"
	case strings.Contains(s, "redistribution and use in source and binary forms") && strings.Contains(s, "neither the name"):
		return "BSD-3-Clause"
	case strings.Contains(s, "redistribution and use in source and binary forms"):
		return "BSD-family-review-required"
	case strings.Contains(s, "permission to use, copy, modify, and/or distribute"):
		return "ISC-family-review-required"
	case strings.Contains(s, "gnu general public license") || strings.Contains(s, "gnu lesser general public license"):
		return "GNU-copyleft-review-required"
	default:
		return "manual-review-required"
	}
}

func run() error {
	if len(os.Args) != 3 {
		return fmt.Errorf("usage: notices-go <binaire> <dossier de sortie>")
	}
	info, err := buildinfo.ReadFile(os.Args[1])
	if err != nil {
		return err
	}
	out := os.Args[2]
	if err := os.MkdirAll(out, 0755); err != nil {
		return err
	}
	if data, err := os.ReadFile("/usr/local/go/LICENSE"); err == nil {
		if err := os.WriteFile(filepath.Join(out, "Go-LICENSE"), data, 0644); err != nil {
			return err
		}
	}
	cache := os.Getenv("GOMODCACHE")
	if cache == "" {
		cache = "/go/pkg/mod"
	}
	modules := []moduleNotice{}
	for _, dep := range info.Deps {
		actual := dep
		if dep.Replace != nil {
			actual = dep.Replace
		}
		row := moduleNotice{Path: actual.Path, Version: actual.Version, Sum: actual.Sum, SourceArchive: "https://proxy.golang.org/" + escaped(actual.Path) + "/@v/" + escaped(actual.Version) + ".zip", Notices: []string{}, LicenseCandidates: []string{}}
		if actual.Version == "" {
			modules = append(modules, row)
			continue
		}
		base := filepath.Join(cache, escaped(actual.Path)+"@"+escaped(actual.Version))
		seen := map[string]bool{}
		err := filepath.WalkDir(base, func(path string, entry fs.DirEntry, walkErr error) error {
			if walkErr != nil {
				return walkErr
			}
			if entry.IsDir() {
				if entry.Name() == ".git" {
					return filepath.SkipDir
				}
				return nil
			}
			name := strings.ToUpper(entry.Name())
			if !strings.HasPrefix(name, "LICENSE") && !strings.HasPrefix(name, "LICENCE") && !strings.HasPrefix(name, "COPYING") && !strings.HasPrefix(name, "NOTICE") && !strings.HasPrefix(name, "COPYRIGHT") {
				return nil
			}
			if entry.Type()&os.ModeSymlink != 0 {
				return fmt.Errorf("notice en lien symbolique non acceptée")
			}
			data, err := os.ReadFile(path)
			if err != nil {
				return err
			}
			rel, err := filepath.Rel(base, path)
			if err != nil {
				return err
			}
			target := filepath.Join(out, "modules", escaped(actual.Path)+"@"+escaped(actual.Version), rel)
			if err := os.MkdirAll(filepath.Dir(target), 0755); err != nil {
				return err
			}
			if err := os.WriteFile(target, data, 0644); err != nil {
				return err
			}
			row.Notices = append(row.Notices, filepath.ToSlash(rel))
			if !strings.Contains(rel, string(filepath.Separator)) {
				kind := candidate(data)
				if !seen[kind] {
					row.LicenseCandidates = append(row.LicenseCandidates, kind)
					seen[kind] = true
				}
			}
			return nil
		})
		if err != nil {
			return fmt.Errorf("notices %s@%s: %w", actual.Path, actual.Version, err)
		}
		if len(row.Notices) == 0 {
			for _, name := range []string{"README.md", "README-CN.md", "README"} {
				data, readErr := os.ReadFile(filepath.Join(base, name))
				if readErr != nil || !strings.Contains(strings.ToLower(string(data)), "license") {
					continue
				}
				target := filepath.Join(out, "modules", escaped(actual.Path)+"@"+escaped(actual.Version), name)
				if err := os.MkdirAll(filepath.Dir(target), 0755); err != nil {
					return err
				}
				if err := os.WriteFile(target, data, 0644); err != nil {
					return err
				}
				row.Notices = append(row.Notices, name)
				kind := candidate(data)
				if !seen[kind] {
					row.LicenseCandidates = append(row.LicenseCandidates, kind)
					seen[kind] = true
				}
			}
		}
		sort.Strings(row.Notices)
		sort.Strings(row.LicenseCandidates)
		modules = append(modules, row)
	}
	sort.Slice(modules, func(i, j int) bool { return modules[i].Path < modules[j].Path })
	report := struct {
		GoVersion string         `json:"goVersion"`
		Scope     string         `json:"scope"`
		Modules   []moduleNotice `json:"modules"`
	}{info.GoVersion, "Modules liés observés dans le binaire ; candidats déduits des textes racine, validation juridique distincte.", modules}
	data, err := json.MarshalIndent(report, "", "  ")
	if err != nil {
		return err
	}
	if err := os.WriteFile(filepath.Join(out, "modules.json"), append(data, '\n'), 0644); err != nil {
		return err
	}
	fmt.Printf("%d modules Go liés : notices conservées sans modification.\n", len(modules))
	return nil
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
