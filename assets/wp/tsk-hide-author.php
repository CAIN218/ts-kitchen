<?php
/**
 * 書いた人のページと名前を、外から見えなくする（WPCode の PHP スニペット。「どこでも実行」）
 * サイトマップの「ユーザー」・書いた人のページ・記事から書いた人へのリンクだけを変える。ログインのしかたは変わらない。
 * 元は GitHub の assets/wp/tsk-hide-author.php。
 */
if ( ! defined( 'ABSPATH' ) ) {
	return;
}

if ( ! function_exists( 'tsk_hide_author_page' ) ) :

function tsk_hide_author_sitemap( $provider, $name ) {
	return 'users' === $name ? false : $provider;
}
add_filter( 'wp_sitemaps_add_provider', 'tsk_hide_author_sitemap', 10, 2 );

function tsk_hide_author_page() {
	if ( is_author() ) {
		global $wp_query;
		$wp_query->set_404();
		status_header( 404 );
		nocache_headers();
	}
}
add_action( 'template_redirect', 'tsk_hide_author_page', 0 );

function tsk_hide_author_link() {
	return home_url( '/' );
}
add_filter( 'author_link', 'tsk_hide_author_link', PHP_INT_MAX );

endif;
