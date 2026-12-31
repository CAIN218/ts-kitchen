<?php
/**
 * Gluten Free T's Kitchen：新しいサイトの読み込み（WPCode の PHP スニペット。「どこでも実行」）
 * 手で直さない。元は GitHub の assets/wp/tsk-site.php と tools/build_wp_site.py。
 *
 * 本文に「tsk:page=…」の印がある固定ページにだけ効く。印の無いページ（今の公開中のページを含む）には何もしない。
 * 例外は1つ：トップページが新しいものになっている間だけ、古い日本語トップのアドレスを / へ移す（トップを戻せば止まる）。
 * 新しい日本語のページに ?lang=en が付いて来た時は、英語のページへ移す（前の英語の入口）。
 * すること：<html> の印・title・head（説明・canonical・hreflang・OGP・構造化データ・アイコン・CSS・JS）を入れ、
 * テーマや Elementor の CSS・JS と、本文の記号や写真を勝手に書き換える動きを、このページでだけ止める。
 */
if ( ! defined( 'ABSPATH' ) ) {
	return;
}

if ( ! function_exists( 'tsk_site_pages' ) ) :

function tsk_site_pages() {
	return array(/*@@PAGES@@*/);
}

/** 今のページが新しいサイトのページなら、その内容。違えば null */
function tsk_site_page() {
	static $page = false;
	if ( false !== $page ) {
		return $page;
	}
	if ( ! did_action( 'wp' ) ) {
		return null;
	}
	$page = null;
	if ( isset( $_GET['elementor-preview'] ) || is_customize_preview() || is_embed() ) { // 編集の画面と、埋め込み用の表示では何もしない（編集に要る JS を外さないため）
		return null;
	}
	$post = is_page() ? get_queried_object() : null;
	if ( $post instanceof WP_Post && ! post_password_required( $post ) && preg_match( '~<!-- tsk:page=([a-z0-9/-]+) -->~', $post->post_content, $m ) ) {
		$all = tsk_site_pages();
		if ( isset( $all[ $m[1] ] ) ) {
			$page       = $all[ $m[1] ];
			$page['id'] = $m[1];
		}
	}
	return $page;
}

/** <html> の印。言語もここで決める */
function tsk_site_html_attributes( $output ) {
	$page = tsk_site_page();
	return $page ? $page['html'] : $output;
}
add_filter( 'language_attributes', 'tsk_site_html_attributes', PHP_INT_MAX );

function tsk_site_body_class( $classes ) {
	$page = tsk_site_page();
	return $page ? array_merge( $classes, explode( ' ', $page['body'] ) ) : $classes;
}
add_filter( 'body_class', 'tsk_site_body_class', PHP_INT_MAX );

function tsk_site_title( $title ) {
	$page = tsk_site_page();
	return $page ? $page['title'] : $title;
}
add_filter( 'pre_get_document_title', 'tsk_site_title', PHP_INT_MAX );

/** Elementor Canvas の viewport を、デモと同じものに（viewport-fit=cover だと iPhone の横向きで端の余白が変わる） */
function tsk_site_viewport( $tag ) {
	return tsk_site_page() ? '<meta name="viewport" content="width=device-width, initial-scale=1">' : $tag;
}
add_filter( 'elementor/template/viewport_tag', 'tsk_site_viewport', PHP_INT_MAX );

/** hreflang は head にまとめて書いてあるので、Polylang の分は出さない（2つの一覧が食い違わないように） */
function tsk_site_hreflang( $links ) {
	return tsk_site_page() ? array() : $links;
}
add_filter( 'pll_rel_hreflang_attributes', 'tsk_site_hreflang', PHP_INT_MAX );

/** Contact Form 7 が、フォームのひな形に改行のタグを足さないように */
function tsk_site_cf7_autop( $autop ) {
	return tsk_site_page() ? false : $autop;
}
add_filter( 'wpcf7_autop_or_not', 'tsk_site_cf7_autop', PHP_INT_MAX );

function tsk_site_head() {
	$page = tsk_site_page();
	if ( $page ) {
		echo $page['head']; // phpcs:ignore WordPress.Security.EscapeOutput -- 固定の文字だけ
	}
}

/** 表示するページが決まったところで、重なるものを外す */
function tsk_site_setup() {
	if ( ! tsk_site_page() ) {
		return;
	}
	add_action( 'wp_head', 'tsk_site_head', 2 );
	remove_action( 'wp_head', 'rel_canonical' );
	remove_action( 'wp_head', 'wp_site_icon', 99 );
	remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
	remove_action( 'wp_print_styles', 'print_emoji_styles' );
	// 最後の1つは AddToAny の共有ボタン。CSS を外すと見えないのに、Tab や読み上げで止まる空のリンクが4つ残るため
	foreach ( array( 'wptexturize', 'wpautop', 'convert_smilies', 'capital_P_dangit', 'wp_filter_content_tags', 'A2A_SHARE_SAVE_add_to_content' ) as $name ) {
		$priority = has_filter( 'the_content', $name );
		if ( false !== $priority ) {
			remove_filter( 'the_content', $name, $priority );
		}
	}
	add_action( 'wp_enqueue_scripts', 'tsk_site_dequeue', PHP_INT_MAX );
	add_action( 'wp_print_styles', 'tsk_site_dequeue', PHP_INT_MAX );
	add_action( 'wp_footer', 'tsk_site_dequeue', 19 );
}
add_action( 'wp', 'tsk_site_setup', PHP_INT_MAX );

/** 移す。home_url() は Polylang が /ja/ などに書き換えることがある（自分へ戻って回り続ける）ので、設定の「サイトアドレス」をそのまま使う */
function tsk_site_go( $path ) {
	$to  = untrailingslashit( get_option( 'home' ) ) . $path;
	$now = (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? $_SERVER['REQUEST_URI'] : '', PHP_URL_PATH ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- 比べるだけ
	if ( trim( $now, '/' ) === trim( (string) wp_parse_url( $to, PHP_URL_PATH ), '/' ) ) {
		return;
	}
	header( 'Cache-Control: no-store' ); // 元に戻した時に、見る人の端末に転送が残らないように
	if ( wp_safe_redirect( $to, 301 ) ) {
		exit;
	}
}

/** 古い日本語トップ（/ja/・/ja/home-ja/。Polylang を止めると /home-ja/）を / へ。トップページの本文が新しいものの時だけ */
function tsk_site_old_address() {
	$path = trim( (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? $_SERVER['REQUEST_URI'] : '', PHP_URL_PATH ), '/' ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- 下の3つと比べるだけ
	if ( ! in_array( $path, array( 'ja', 'ja/home-ja', 'home-ja' ), true ) || is_preview() ) {
		return;
	}
	$top = 'page' === get_option( 'show_on_front' ) ? get_post( (int) get_option( 'page_on_front' ) ) : null;
	if ( $top && 'publish' === $top->post_status && false !== strpos( $top->post_content, '<!-- tsk:page=ja/home -->' ) ) {
		tsk_site_go( '/' );
	}
}
add_action( 'template_redirect', 'tsk_site_old_address', 0 );

/** 前の英語ページの入口（/menu/?lang=en など）を、新しい英語のページへ。英語のページが公開されている時だけ */
function tsk_site_old_english() {
	$page = tsk_site_page();
	if ( ! $page || is_preview() || ! isset( $_GET['lang'] ) || 'en' !== $_GET['lang'] || 0 !== strpos( $page['id'], 'ja/' ) ) { // phpcs:ignore WordPress.Security.NonceVerification
		return;
	}
	$path = 'ja/home' === $page['id'] ? 'en' : 'en/' . substr( $page['id'], 3 );
	$to   = get_page_by_path( $path );
	if ( $to && 'publish' === $to->post_status && false !== strpos( $to->post_content, '<!-- tsk:page=en/' ) ) {
		tsk_site_go( '/' . $path . '/' );
	}
}
add_action( 'template_redirect', 'tsk_site_old_english', 0 );

/** Turnstile は、隠してあるフォームの中では自動で出さない。送る時に form.js が確認画面のほうに出す */
function tsk_site_turnstile( $html ) {
	$page = tsk_site_page();
	return $page && preg_match( '~/media$~', $page['id'] ) ? preg_replace( '~(<div class="[^"]*)\bcf-turnstile\b~', '$1', $html ) : $html;
}
add_filter( 'wpcf7_form_elements', 'tsk_site_turnstile', 20 );

/** テーマ・Elementor・ほかのプラグインの CSS と JS を外す。残すのは、ログイン中の管理バーと、お問い合わせのページのフォーム・reCAPTCHA・Turnstile だけ */
function tsk_site_dequeue() {
	$page = tsk_site_page();
	$form = $page && preg_match( '~/media$~', $page['id'] );
	foreach ( array( wp_styles(), wp_scripts() ) as $list ) {
		foreach ( (array) $list->queue as $handle ) {
			$keep = 'admin-bar' === $handle || ( $form && $list instanceof WP_Scripts && preg_match( '~^(contact-form-7|google-recaptcha|cloudflare-turnstile|wpcf7-)~', $handle ) );
			if ( ! $keep ) {
				$list->dequeue( $handle );
			}
		}
	}
}

endif;
